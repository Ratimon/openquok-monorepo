import { isPaidSubscriptionTier, type PaidSubscriptionTier } from "openquok-common";

import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { SubscriptionRepository } from "../repositories/SubscriptionRepository";
import type {
    LaunchShowcaseBundledSku,
    LaunchShowcaseEntryRow,
    LaunchShowcaseSku,
} from "../data/types/launchShowcaseTypes";
import {
    creditsForLaunchShowcaseProduct,
    launchSkuForLaunchShowcaseProduct,
    type LaunchShowcaseStripeProduct,
} from "../config/stripePriceConfig";
import { AppError } from "../errors/AppError";
import { rollingWeekStartIso, weeklyNewPostGroupLimitForSku } from "../utils/launchShowcase/launchShowcaseSlots";
import { logger } from "../utils/Logger";

const STANDARD_BUNDLED_TIERS = new Set<PaidSubscriptionTier>(["SOLO", "TEAM"]);
const PREMIUM_BUNDLED_TIERS = new Set<PaidSubscriptionTier>(["ULTIMATE", "MAX"]);

const FREE_LAUNCH_SLOT_STATUSES = new Set<LaunchShowcaseEntryRow["status"]>([
    "queued",
    "approved",
    "unpublished",
]);

export const LAUNCH_CHECKOUT_REQUIRED_ERROR_CODE = "LAUNCH_CHECKOUT_REQUIRED";
export const LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE = "LAUNCH_BLOCKED_DURING_TRIAL";
export const FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE = "FREE_WEEKLY_LAUNCH_LIMIT_REACHED";

export type LaunchShowcaseEntitlementsDto = {
    bundledLaunchSku: LaunchShowcaseBundledSku | null;
    bundledLaunchGrantConsumed: boolean;
    creditBalance: number;
    extraSlotExpiresAt: string | null;
};

export type LaunchShowcaseNewPostGroupPlan = {
    onChart: boolean;
};

export class LaunchShowcaseBillingService {
    constructor(
        private readonly launchShowcaseRepository: LaunchShowcaseRepository,
        private readonly subscriptionRepository: SubscriptionRepository
    ) {}

    /**
     * Scheduler trial: blocks credit-pack checkout and subscription-included launch grants.
     * Does not apply to the workspace free launch slot or one-time Standard/Premium checkout.
     */
    async assertLaunchBenefitsAllowedForOrganization(organizationId: string): Promise<void> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (org?.is_trialing) {
            throw new AppError(
                "Launch credits unlock after your subscription trial ends and your first invoice is paid",
                402,
                { errorCode: LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE }
            );
        }
    }

    /** One-time listing checkout and free launch are allowed during scheduler trial. */
    async assertLaunchShowcaseCheckoutProductAllowed(
        organizationId: string,
        product: LaunchShowcaseStripeProduct
    ): Promise<void> {
        if (launchSkuForLaunchShowcaseProduct(product) != null) {
            return;
        }
        await this.assertLaunchBenefitsAllowedForOrganization(organizationId);
    }

    async getEntitlements(organizationId: string): Promise<LaunchShowcaseEntitlementsDto> {
        const row = await this.launchShowcaseRepository.ensureOrganizationEntitlements(organizationId);
        return {
            bundledLaunchSku: row.bundled_launch_sku,
            bundledLaunchGrantConsumed: row.bundled_launch_grant_consumed,
            creditBalance: row.credit_balance,
            extraSlotExpiresAt: row.extra_slot_expires_at,
        };
    }

    /**
     * Entitled `launch_sku` for workspace upsert: only Stripe checkout, queue grant, or an
     * existing paid row may set Standard/Premium. Maker selection lives in `target_launch_sku`.
     */
    resolveLaunchSkuForWorkspaceUpsert(params: {
        /** Persisted on `target_launch_sku`; does not change entitled tier here. */
        requestedSku: LaunchShowcaseSku;
        existingLaunchSku?: LaunchShowcaseSku | null;
    }): LaunchShowcaseSku {
        void params.requestedSku;
        const existing = params.existingLaunchSku ?? null;
        if (existing === "standard" || existing === "premium") {
            return existing;
        }
        return "free";
    }

    async assertCanUseFreeLaunchSku(params: {
        organizationId: string;
        entryId?: string | null;
        entry?: Pick<LaunchShowcaseEntryRow, "id" | "organization_id" | "launch_sku" | "status"> | null;
    }): Promise<void> {
        const entryId = params.entryId?.trim() || params.entry?.id;
        const entry =
            params.entry ??
            (entryId ? await this.launchShowcaseRepository.findEntryById(entryId) : null);
        if (
            entry &&
            entry.organization_id === params.organizationId &&
            entry.launch_sku === "free" &&
            FREE_LAUNCH_SLOT_STATUSES.has(entry.status)
        ) {
            return;
        }

        const consumedCount = await this.launchShowcaseRepository.countFreeLaunchEntriesForOrganization(
            params.organizationId
        );
        if (consumedCount >= 1) {
            throw new AppError(
                "This workspace has already used its one free launch listing",
                402,
                { errorCode: "FREE_LAUNCH_LIMIT_REACHED" }
            );
        }
    }

    bundledSkuForSubscriptionTier(tier: PaidSubscriptionTier): LaunchShowcaseBundledSku | null {
        if (STANDARD_BUNDLED_TIERS.has(tier)) return "standard";
        if (PREMIUM_BUNDLED_TIERS.has(tier)) return "premium";
        return null;
    }

    async tryGrantBundledLaunchFromPaidSubscription(params: {
        organizationId: string;
        subscriptionTier: PaidSubscriptionTier;
    }): Promise<boolean> {
        const bundledSku = this.bundledSkuForSubscriptionTier(params.subscriptionTier);
        if (!bundledSku) return false;

        const org = await this.subscriptionRepository.getOrganizationBilling(params.organizationId);
        if (!org || org.is_trialing) {
            return false;
        }

        const granted = await this.launchShowcaseRepository.tryGrantBundledLaunchSku(
            params.organizationId,
            bundledSku
        );
        if (granted) {
            logger.info({
                msg: "[LaunchShowcase] granted bundled launch SKU from paid subscription invoice",
                organizationId: params.organizationId,
                bundledSku,
            });
        }
        return granted;
    }

    async isLaunchCheckoutFulfilled(params: {
        organizationId: string;
        product: LaunchShowcaseStripeProduct;
        entryId: string;
    }): Promise<boolean> {
        const launchSku = launchSkuForLaunchShowcaseProduct(params.product);
        if (!launchSku) return false;
        const entryId = params.entryId.trim();
        if (!entryId) return false;
        const entry = await this.launchShowcaseRepository.findEntryById(entryId);
        return Boolean(
            entry &&
                entry.organization_id === params.organizationId &&
                entry.launch_sku === launchSku
        );
    }

    async applyLaunchShowcaseCheckoutProduct(params: {
        organizationId: string;
        product: LaunchShowcaseStripeProduct;
        entryId?: string | null;
    }): Promise<void> {
        await this.assertLaunchShowcaseCheckoutProductAllowed(params.organizationId, params.product);

        const credits = creditsForLaunchShowcaseProduct(params.product);
        if (credits != null) {
            await this.launchShowcaseRepository.addCreditBalance(params.organizationId, credits);
            logger.info({
                msg: "[LaunchShowcase] credited workspace from checkout",
                organizationId: params.organizationId,
                product: params.product,
                credits,
            });
            return;
        }

        const launchSku = launchSkuForLaunchShowcaseProduct(params.product);
        if (!launchSku) return;

        const entryId = params.entryId?.trim();
        if (!entryId) {
            throw new AppError("Launch checkout requires a listing entry id", 400);
        }
        if (
            await this.isLaunchCheckoutFulfilled({
                organizationId: params.organizationId,
                product: params.product,
                entryId,
            })
        ) {
            logger.info({
                msg: "[LaunchShowcase] launch checkout already fulfilled (idempotent)",
                organizationId: params.organizationId,
                entryId,
                launchSku,
            });
            return;
        }
        const entry = await this.launchShowcaseRepository.findEntryById(entryId);
        if (!entry || entry.organization_id !== params.organizationId) {
            throw new AppError("Listing not found for launch checkout", 404);
        }
        await this.launchShowcaseRepository.updateEntryLaunchSku({
            entryId: entry.id,
            organizationId: entry.organization_id,
            launchSku,
        });
        logger.info({
            msg: "[LaunchShowcase] applied paid launch SKU from checkout",
            organizationId: params.organizationId,
            entryId: entry.id,
            launchSku,
        });
    }

    async resolvePaidLaunchSkuForQueue(params: {
        organizationId: string;
        entry: LaunchShowcaseEntryRow;
        requestedSku: LaunchShowcaseSku;
    }): Promise<LaunchShowcaseSku> {
        if (params.requestedSku === "free") {
            await this.assertCanUseFreeLaunchSku({
                organizationId: params.organizationId,
                entry: params.entry,
            });
            return "free";
        }

        if (params.entry.launch_sku === params.requestedSku) {
            return params.requestedSku;
        }

        const entitlements = await this.launchShowcaseRepository.ensureOrganizationEntitlements(
            params.organizationId
        );
        if (
            !entitlements.bundled_launch_grant_consumed &&
            entitlements.bundled_launch_sku === params.requestedSku
        ) {
            const org = await this.subscriptionRepository.getOrganizationBilling(params.organizationId);
            if (org?.is_trialing) {
                throw new AppError(
                    "Bundled launch grants apply after your first paid subscription invoice",
                    402
                );
            }
            await this.launchShowcaseRepository.markBundledLaunchGrantConsumed(params.organizationId);
            return params.requestedSku;
        }

        throw new AppError(
            `Purchase ${params.requestedSku === "premium" ? "Premium" : "Standard"} Launch or use your bundled subscription grant before queueing`,
            402
        );
    }

    async planNewPostGroup(params: {
        organizationId: string;
        entry: LaunchShowcaseEntryRow;
    }): Promise<LaunchShowcaseNewPostGroupPlan> {
        void params.organizationId;
        return { onChart: true };
    }

    /** Paid subscription (not on scheduler trial): unlimited weekly post groups and no chart-listing credits. */
    async chartAutoListIncludedForOrganization(organizationId: string): Promise<boolean> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (!org || org.is_trialing) return false;
        const subscription = await this.subscriptionRepository.getSubscriptionByOrganizationId(organizationId);
        return Boolean(subscription && isPaidSubscriptionTier(subscription.subscription_tier));
    }

    /** True when scheduler trial withholds subscription-included chart perks (not one-time launch checkout). */
    async schedulerTrialBlocksLaunchForOrganization(organizationId: string): Promise<boolean> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        return Boolean(org?.is_trialing);
    }

    /** Unlimited when the workspace has a paid subscription (not on scheduler trial). */
    async resolveWeeklyNewPostGroupLimitForEntry(params: {
        organizationId: string;
        entry: LaunchShowcaseEntryRow;
    }): Promise<number | null> {
        if (await this.chartAutoListIncludedForOrganization(params.organizationId)) {
            return null;
        }
        return weeklyNewPostGroupLimitForSku(params.entry.launch_sku);
    }

    async requireCreditForNewShowcasePost(params: {
        organizationId: string;
        entry: LaunchShowcaseEntryRow;
        source: "native" | "openquok";
        createsNewGroup: boolean;
    }): Promise<void> {
        const canBuyCredits = await this.launchShowcaseRepository.organizationHasApprovedEntry(
            params.organizationId
        );
        if (!canBuyCredits) return;

        if (await this.chartAutoListIncludedForOrganization(params.organizationId)) {
            return;
        }

        if (params.source === "openquok" && !params.createsNewGroup) {
            const consumed = await this.launchShowcaseRepository.tryConsumeCredits(params.organizationId, 1);
            if (!consumed) {
                throw new AppError("Insufficient launch credits for scheduler listing", 402);
            }
            return;
        }

        if (!params.createsNewGroup) return;

        const weeklyLimit = await this.resolveWeeklyNewPostGroupLimitForEntry({
            organizationId: params.organizationId,
            entry: params.entry,
        });
        if (weeklyLimit == null) return;

        const createdThisWeek = await this.launchShowcaseRepository.countPostGroupsCreatedSince(
            params.entry.id,
            rollingWeekStartIso()
        );
        if (createdThisWeek < weeklyLimit) return;

        const consumed = await this.launchShowcaseRepository.tryConsumeCredits(params.organizationId, 1);
        if (!consumed) {
            const skuLabel =
                params.entry.launch_sku === "premium"
                    ? "Premium Launch"
                    : params.entry.launch_sku === "standard"
                      ? "Standard Launch"
                      : "Free Launch";
            throw new AppError(
                `${skuLabel} allows at most ${weeklyLimit} posts listed per week. Buy credits for more.`,
                402,
                { errorCode: FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE }
            );
        }
    }
}