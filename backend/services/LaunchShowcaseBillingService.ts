import type { PaidSubscriptionTier } from "openquok-common";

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
import {
    FREE_WEEKLY_NEW_POST_GROUP_LIMIT,
    resolveConcurrentListingCap,
} from "../utils/launchShowcase/launchShowcaseSlots";
import { logger } from "../utils/Logger";

const STANDARD_BUNDLED_TIERS = new Set<PaidSubscriptionTier>(["SOLO", "TEAM"]);
const PREMIUM_BUNDLED_TIERS = new Set<PaidSubscriptionTier>(["ULTIMATE", "MAX"]);

export type LaunchShowcaseEntitlementsDto = {
    bundledLaunchSku: LaunchShowcaseBundledSku | null;
    bundledLaunchGrantConsumed: boolean;
    creditBalance: number;
    extraSlotExpiresAt: string | null;
};

export type LaunchShowcaseNewPostGroupPlan = {
    concurrentCap: number;
    onChart: boolean;
};

export class LaunchShowcaseBillingService {
    constructor(
        private readonly launchShowcaseRepository: LaunchShowcaseRepository,
        private readonly subscriptionRepository: SubscriptionRepository
    ) {}

    async getEntitlements(organizationId: string): Promise<LaunchShowcaseEntitlementsDto> {
        const row = await this.launchShowcaseRepository.ensureOrganizationEntitlements(organizationId);
        return {
            bundledLaunchSku: row.bundled_launch_sku,
            bundledLaunchGrantConsumed: row.bundled_launch_grant_consumed,
            creditBalance: row.credit_balance,
            extraSlotExpiresAt: row.extra_slot_expires_at,
        };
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

    async applyLaunchShowcaseCheckoutProduct(params: {
        organizationId: string;
        product: LaunchShowcaseStripeProduct;
        entryId?: string | null;
    }): Promise<void> {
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
        const entry = await this.launchShowcaseRepository.findEntryById(entryId);
        if (!entry || entry.organization_id !== params.organizationId) {
            throw new AppError("Listing not found for launch checkout", 404);
        }
        await this.launchShowcaseRepository.upsertEntry({
            id: entry.id,
            organizationId: entry.organization_id,
            productProfileId: entry.product_profile_id,
            slug: entry.slug,
            launchSku,
            createdByUserId: entry.created_by_user_id,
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
        const entitlements = await this.launchShowcaseRepository.getOrganizationEntitlements(
            params.organizationId
        );
        const cap = resolveConcurrentListingCap(
            params.entry.launch_sku,
            entitlements?.extra_slot_expires_at ?? null
        );

        if (params.entry.launch_sku === "free") {
            const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
            const createdThisWeek = await this.launchShowcaseRepository.countPostGroupsCreatedSince(
                params.entry.id,
                since
            );
            if (createdThisWeek >= FREE_WEEKLY_NEW_POST_GROUP_LIMIT) {
                throw new AppError(
                    `Free Launch allows at most ${FREE_WEEKLY_NEW_POST_GROUP_LIMIT} new chart rows per week`,
                    402
                );
            }
        }

        const onChartCount = await this.launchShowcaseRepository.countOnChartGroups(params.entry.id);
        return {
            concurrentCap: cap,
            onChart: onChartCount < cap,
        };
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

        if (params.source === "openquok") {
            const consumed = await this.launchShowcaseRepository.tryConsumeCredits(params.organizationId, 1);
            if (!consumed) {
                throw new AppError("Insufficient launch credits for scheduler listing", 402);
            }
            return;
        }

        if (!params.createsNewGroup) return;

        const entitlements = await this.launchShowcaseRepository.getOrganizationEntitlements(
            params.organizationId
        );
        const cap = resolveConcurrentListingCap(
            params.entry.launch_sku,
            entitlements?.extra_slot_expires_at ?? null
        );
        const totalGroups = await this.launchShowcaseRepository.countPostGroupsForEntry(params.entry.id);
        if (totalGroups < cap) return;

        const consumed = await this.launchShowcaseRepository.tryConsumeCredits(params.organizationId, 1);
        if (!consumed) {
            throw new AppError(
                "Concurrent listing cap reached; buy credits for another import or a 30-day extra slot",
                402
            );
        }
    }
}