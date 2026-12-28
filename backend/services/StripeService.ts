import Stripe from "stripe";
import groupBy from "lodash/groupBy.js";
import {
    isPaidSubscriptionTier,
    PAID_SUBSCRIPTION_TIERS,
    pricing,
    type PaidSubscriptionTier,
    type SubscriptionPeriod,
} from "openquok-common";
import { getStripeClient } from "../connections/stripe";
import { config } from "../config/GlobalConfig";
import {
    configuredLaunchShowcaseStripePriceId,
    configuredStripePriceId,
    launchSkuForLaunchShowcaseProduct,
    type LaunchShowcaseStripePriceIdMap,
    type LaunchShowcaseStripeProduct,
    type StripePriceIdMap,
} from "../config/stripePriceConfig";
import type { LaunchShowcaseBillingService } from "./LaunchShowcaseBillingService";
import { UserValidationError } from "../errors/UserError";
import { makeId } from "../utils/ids/makeId";
import { logger } from "../utils/Logger";
import type {
    OrganizationSubscriptionRow,
    SubscriptionRepository,
} from "../repositories/SubscriptionRepository";
import type { SubscriptionService } from "./SubscriptionService";
import type { OrganizationRepository } from "../repositories/OrganizationRepository";
import type { UserRepository } from "../repositories/UserRepository";
import type { TrialBrowserService } from "./TrialBrowserService";
import { normalizeCloudTrialBrowserSignal } from "../utils/billing/resolveCloudTrialBrowserSignal";
import {
    finishTrialResultFromSubscription,
    isTrialConversionFinishedStatus,
    type FinishTrialResult,
} from "./billing/finishTrialPaymentResult";

const STRIPE_SERVICE_METADATA = "openquok";
const STRIPE_METADATA_CLOUD_TRIAL_BROWSER_SIGNAL = "cloudTrialBrowserSignalId";
const STRIPE_METADATA_LAUNCH_SHOWCASE_PRODUCT = "launchShowcaseProduct";
const STRIPE_METADATA_LAUNCH_SHOWCASE_ENTRY_ID = "launchShowcaseEntryId";

const LAUNCH_SHOWCASE_PRODUCTS = new Set<LaunchShowcaseStripeProduct>([
    "launch_standard",
    "launch_premium",
    "credit_1",
    "credit_200",
]);

export type CheckoutPollStatus = {
    status: 0 | 1 | 2;
    /** Workspace that owns the subscription row (for switching `showorg` after redirect). */
    organizationId?: string;
};

export type SubscriptionPaymentBillingStatus =
    | "active"
    | "past_due"
    | "trialing"
    | "unpaid"
    | "incomplete"
    | "unknown";

export type { FinishTrialResult } from "./billing/finishTrialPaymentResult";

export type RetryOpenInvoiceResult = {
    paid: boolean;
    message?: string;
    finishTrial?: FinishTrialResult;
};

export interface BillingSubscribeBody {
    period: SubscriptionPeriod;
    billing: PaidSubscriptionTier;
    stripePriceId: string;
}

export interface LaunchShowcaseCheckoutBody {
    product: LaunchShowcaseStripeProduct;
    stripePriceId: string;
    entryId?: string;
}

/** Live or catalog price row grouped by Stripe recurring interval (`month` / `year`). */
export interface SubscriptionTierPriceRow {
    name: string;
    recurring: string;
    price: number;
}

export type SubscriptionTiersPackages = Record<string, SubscriptionTierPriceRow[]>;

const STRIPE_PRICE_LOOKUP_KEYS = PAID_SUBSCRIPTION_TIERS.flatMap((tier) => [
    `${tier.toLowerCase()}_monthly`,
    `${tier.toLowerCase()}_yearly`,
]);

export class StripeService {
    constructor(
        private readonly subscriptionRepository: SubscriptionRepository,
        private readonly subscriptionService: SubscriptionService,
        private readonly organizationRepository: OrganizationRepository,
        private readonly userRepository: UserRepository,
        private readonly trialBrowserService?: TrialBrowserService,
        private readonly launchShowcaseBillingService?: LaunchShowcaseBillingService
    ) {}

    private frontendUrl(): string {
        return String((config.server as { frontendDomainUrl?: string }).frontendDomainUrl ?? "").replace(
            /\/+$/,
            ""
        );
    }

    /** Surface Stripe API failures as 400 responses the billing UI can display. */
    private rethrowStripeAsValidation(error: unknown): never {
        if (error instanceof Stripe.errors.StripeError) {
            throw new UserValidationError(error.message);
        }
        throw error;
    }

    private isMissingStripeCustomerError(error: unknown): boolean {
        if (error instanceof Stripe.errors.StripeInvalidRequestError) {
            return error.code === "resource_missing" || /No such customer/i.test(error.message);
        }
        return error instanceof Error && /No such customer/i.test(error.message);
    }

    validateWebhook(rawBody: Buffer | string, signature: string): Stripe.Event {
        const stripeCfg = config.stripe as { webhookSecret?: string } | undefined;
        const secret = stripeCfg?.webhookSecret?.trim();
        if (!secret) {
            throw new Error("Stripe webhook secret is not configured (STRIPE_WEBHOOK_SECRET).");
        }
        try {
            return getStripeClient().webhooks.constructEvent(rawBody, signature, secret);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            if (message.includes("No signatures found matching")) {
                throw new Error(
                    `${message} Check STRIPE_WEBHOOK_SECRET: with \`stripe listen\`, use the whsec_… secret printed by the CLI for this session, not the Dashboard webhook signing secret. Forward to the API port (localhost:3000), not the Vite dev server.`
                );
            }
            throw error;
        }
    }

    private normalizeBillingEmail(rawEmail: string | null | undefined): string {
        const raw = rawEmail?.trim();
        if (!raw) return "billing@openquok.local";
        if (raw.includes("@")) return raw;
        return `${raw}@billing.local`;
    }

    private billingDisplayName(fullName: string | null | undefined, fallback: string): string {
        const name = fullName?.trim();
        return name || fallback;
    }

    /** Billing contact name/email for Stripe Customer (portal + checkout). */
    private async resolveBillingContact(
        organizationId: string,
        authUserId?: string
    ): Promise<{ name: string; email: string }> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        const orgName = org?.name?.trim() || "Workspace";

        const authId = authUserId?.trim();
        if (authId) {
            const { userData } = await this.userRepository.findFullUserByUserId(authId);
            if (userData) {
                return {
                    name: this.billingDisplayName(userData.full_name, orgName),
                    email: this.normalizeBillingEmail(userData.email),
                };
            }
        }

        const { members } = await this.organizationRepository.getTeam(organizationId);
        const lead = members.find((m) => m.role === "owner") ?? members[0];
        return {
            name: this.billingDisplayName(lead?.full_name, orgName),
            email: this.normalizeBillingEmail(lead?.email),
        };
    }

    private async syncStripeCustomerProfile(
        customerId: string,
        contact: { name: string; email: string }
    ): Promise<void> {
        await getStripeClient().customers.update(customerId, {
            name: contact.name,
            email: contact.email,
        });
    }

    private async createStripeCustomerForOrganization(
        organizationId: string,
        authUserId?: string
    ): Promise<string> {
        const contact = await this.resolveBillingContact(organizationId, authUserId);

        const customer = await getStripeClient().customers.create({
            email: contact.email,
            name: contact.name,
            metadata: { organizationId, service: STRIPE_SERVICE_METADATA },
        });
        await this.subscriptionRepository.updateStripeCustomerId(organizationId, customer.id);
        return customer.id;
    }

    async createOrGetCustomer(organizationId: string): Promise<string> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (!org) {
            throw new Error("Organization not found");
        }

        const storedId = org.stripe_customer_id?.trim();
        if (storedId) {
            const stripe = getStripeClient();
            try {
                const customer = await stripe.customers.retrieve(storedId);
                if (!("deleted" in customer && customer.deleted)) {
                    return storedId;
                }
                logger.warn({
                    msg: "Stripe customer was deleted; creating a new customer for the workspace",
                    organizationId,
                    stripeCustomerId: storedId,
                });
                await this.subscriptionRepository.clearStripeCustomerId(organizationId);
            } catch (error) {
                if (this.isMissingStripeCustomerError(error)) {
                    logger.warn({
                        msg: "Stale Stripe customer id; creating a new customer for the workspace",
                        organizationId,
                        stripeCustomerId: storedId,
                    });
                    await this.subscriptionRepository.clearStripeCustomerId(organizationId);
                } else {
                    throw error;
                }
            }
        }

        return this.createStripeCustomerForOrganization(organizationId);
    }

    private stripePriceIds(): StripePriceIdMap {
        return (config.stripe as { priceIds?: StripePriceIdMap }).priceIds ?? ({} as StripePriceIdMap);
    }

    private launchShowcaseStripePriceIds(): LaunchShowcaseStripePriceIdMap {
        return (
            (config.stripe as { launchShowcasePriceIds?: LaunchShowcaseStripePriceIdMap })
                .launchShowcasePriceIds ?? ({} as LaunchShowcaseStripePriceIdMap)
        );
    }

    private billingEnabled(): boolean {
        const stripeCfg = config.stripe as { publishableKey?: string } | undefined;
        return Boolean(stripeCfg?.publishableKey?.trim());
    }

    /** One 7-day Cloud trial per account and per Stripe customer (org flag + user + Stripe history). */
    async resolveCheckoutTrialEligibility(
        organizationId: string,
        userId: string,
        browserSignalId?: string | null
    ): Promise<boolean> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (!org?.allow_trial) {
            return false;
        }
        if (await this.subscriptionRepository.hasUserConsumedCloudTrial(userId)) {
            return false;
        }
        if (this.billingEnabled() && (await this.trialBrowserService?.hasBrowserConsumedTrial(browserSignalId))) {
            return false;
        }
        const customer = org.stripe_customer_id?.trim();
        if (customer) {
            const subs = await getStripeClient().subscriptions.list({
                customer,
                status: "all",
                limit: 1,
            });
            if (subs.data.length > 0) {
                return false;
            }
        }
        return true;
    }

    private packagesFromCatalog(): SubscriptionTiersPackages {
        const rows: SubscriptionTierPriceRow[] = PAID_SUBSCRIPTION_TIERS.flatMap((tier) => {
            const plan = pricing[tier];
            return [
                { name: tier, recurring: "month", price: plan.month_price },
                { name: tier, recurring: "year", price: plan.year_price },
            ];
        });
        return groupBy(rows, "recurring");
    }

    private stripePriceAmountUsd(price: Stripe.Price): number {
        const tiered = price.tiers?.[0]?.unit_amount;
        if (tiered != null) return tiered / 100;
        return (price.unit_amount ?? 0) / 100;
    }

    private mapStripePricesToPackages(prices: Stripe.Price[]): SubscriptionTiersPackages {
        const rows: SubscriptionTierPriceRow[] = [];
        for (const p of prices) {
            const interval = p.recurring?.interval;
            if (!interval) continue;
            const product = p.product;
            const name =
                typeof product === "object" && product && "name" in product
                    ? String(product.name ?? "")
                    : "";
            if (!name) continue;
            rows.push({
                name,
                recurring: interval,
                price: this.stripePriceAmountUsd(p),
            });
        }
        return groupBy(rows, "recurring");
    }

    private async fetchConfiguredStripePrices(): Promise<Stripe.Price[]> {
        const stripe = getStripeClient();
        const ids: string[] = [];
        const priceIds = this.stripePriceIds();
        for (const tier of PAID_SUBSCRIPTION_TIERS) {
            const monthly = configuredStripePriceId(priceIds, tier, "MONTHLY");
            const yearly = configuredStripePriceId(priceIds, tier, "YEARLY");
            if (monthly) ids.push(monthly);
            if (yearly) ids.push(yearly);
        }
        const uniqueIds = [...new Set(ids)];
        const prices = await Promise.all(
            uniqueIds.map((id) =>
                stripe.prices.retrieve(id, { expand: ["product"] })
            )
        );
        return prices.filter((p) => p.active);
    }

    /**
     * Active Stripe prices grouped by billing interval (`month` / `year`).
     * Uses Dashboard lookup keys when present, else configured price ids, else the plan catalog.
     */
    async getPackages(): Promise<SubscriptionTiersPackages> {
        if (!this.billingEnabled()) {
            return this.packagesFromCatalog();
        }

        try {
            const stripe = getStripeClient();
            const listed = await stripe.prices.list({
                active: true,
                expand: ["data.tiers", "data.product"],
                lookup_keys: [...STRIPE_PRICE_LOOKUP_KEYS],
                limit: 100,
            });
            if (listed.data.length > 0) {
                return this.mapStripePricesToPackages(listed.data);
            }

            const configured = await this.fetchConfiguredStripePrices();
            if (configured.length > 0) {
                return this.mapStripePricesToPackages(configured);
            }
        } catch {
            /* Stripe unavailable — fall back to catalog amounts */
        }

        return this.packagesFromCatalog();
    }

    /**
     * Prefer price id from the web app; optional backend env fallback; then auto-create (checkout only).
     * Proration previews set `allowAutoCreate: false` so Stripe products are never provisioned implicitly.
     */
    private async resolvePriceId(
        tier: PaidSubscriptionTier,
        period: SubscriptionPeriod,
        stripePriceIdFromClient?: string,
        options?: { allowAutoCreate?: boolean }
    ): Promise<string> {
        const fromClient = stripePriceIdFromClient?.trim();
        const configured = configuredStripePriceId(this.stripePriceIds(), tier, period);
        if (fromClient) {
            // Same id as backend env — skip Stripe prices.retrieve (anti-tamper already satisfied).
            if (configured && configured === fromClient) {
                return fromClient;
            }
            await this.assertPriceMatchesPlan(fromClient, tier, period);
            return fromClient;
        }
        if (configured) {
            return configured;
        }
        if (options?.allowAutoCreate === false) {
            throw new UserValidationError(
                "Stripe price is not configured for this plan. Set STRIPE_PRICE_ID_* in the backend env (use the same price_… ids as VITE_PUBLIC_STRIPE_PRICE_ID_* on the web)."
            );
        }
        return this.findOrCreatePrice(tier, period);
    }

    /** Ensure the Stripe Price amount and interval match openquok-common pricing (anti-tamper). */
    private async assertPriceMatchesPlan(
        priceId: string,
        tier: PaidSubscriptionTier,
        period: SubscriptionPeriod
    ): Promise<void> {
        const stripe = getStripeClient();
        const price = await stripe.prices.retrieve(priceId);
        const limits = pricing[tier];
        const expectedCents =
            (period === "MONTHLY" ? limits.month_price : limits.year_price) * 100;
        const expectedInterval = period === "MONTHLY" ? "month" : "year";

        if (!price.active) {
            throw new UserValidationError("This Stripe price is not active.");
        }
        if (price.unit_amount !== expectedCents) {
            throw new UserValidationError(
                "Stripe price amount does not match the selected plan. Check VITE_PUBLIC_STRIPE_PRICE_ID_* in the web env."
            );
        }
        if (price.recurring?.interval !== expectedInterval) {
            throw new UserValidationError(
                "Stripe price billing interval does not match the selected cadence."
            );
        }
    }

    private async findOrCreatePrice(
        tier: PaidSubscriptionTier,
        period: SubscriptionPeriod
    ): Promise<string> {
        const stripe = getStripeClient();
        const limits = pricing[tier];
        const amountUsd =
            period === "MONTHLY" ? limits.month_price : limits.year_price;
        const interval = period === "MONTHLY" ? "month" : "year";
        const nickname = `${tier} ${period}`;

        const products = await stripe.products.list({ active: true, limit: 100 });
        let product =
            products.data.find((p) => p.name?.toUpperCase() === tier) ??
            (await stripe.products.create({ name: tier, active: true }));

        const prices = await stripe.prices.list({ active: true, product: product.id, limit: 100 });
        const existing = prices.data.find(
            (p) =>
                p.recurring?.interval === interval &&
                p.nickname === nickname &&
                p.unit_amount === amountUsd * 100
        );
        if (existing?.id) return existing.id;

        const created = await stripe.prices.create({
            active: true,
            product: product.id,
            currency: "usd",
            nickname,
            unit_amount: amountUsd * 100,
            recurring: { interval },
        });
        return created.id;
    }

    async subscribe(params: {
        organizationId: string;
        userId: string;
        body: BillingSubscribeBody;
        allowTrial: boolean;
        cloudTrialBrowserSignalId?: string | null;
    }): Promise<{ url?: string; clientSecret?: string; updated?: boolean; portal?: string }> {
        const customer = await this.createOrGetCustomer(params.organizationId);
        const uniqueId = makeId(12);
        const browserSignalMetadata = this.cloudTrialBrowserStripeMetadata(
            params.cloudTrialBrowserSignalId
        );
        const priceId = await this.resolvePriceId(
            params.body.billing,
            params.body.period,
            params.body.stripePriceId
        );
        const stripe = getStripeClient();
        const frontend = this.frontendUrl();

        try {
            const activeSubs = await stripe.subscriptions.list({
                customer,
                status: "all",
                limit: 20,
            });
            const current = activeSubs.data.find(
                (s) => s.status === "active" || s.status === "trialing"
            );

            if (current) {
                const itemId = current.items.data[0]?.id;
                if (!itemId) {
                    throw new UserValidationError(
                        "This Stripe subscription cannot be changed automatically. Use the billing portal or contact support."
                    );
                }
                try {
                    const updated = await stripe.subscriptions.update(current.id, {
                        items: [{ id: itemId, price: priceId }],
                        proration_behavior: "create_prorations",
                        metadata: {
                            service: STRIPE_SERVICE_METADATA,
                            billing: params.body.billing,
                            period: params.body.period,
                            uniqueId,
                            userId: params.userId,
                            organizationId: params.organizationId,
                            ...browserSignalMetadata,
                        },
                    });
                    await this.syncSubscriptionFromStripe(updated);
                    return { updated: true };
                } catch (updateError) {
                    try {
                        const portal = await this.createBillingPortalSession(
                            params.organizationId,
                            params.userId
                        );
                        return { portal };
                    } catch {
                        if (updateError instanceof UserValidationError) {
                            throw updateError;
                        }
                        this.rethrowStripeAsValidation(updateError);
                    }
                }
            }

            if (!frontend) {
                throw new UserValidationError(
                    "FRONTEND_DOMAIN_URL is not configured. Set it in the backend env for checkout redirect URLs."
                );
            }

            const session = await stripe.checkout.sessions.create({
                mode: "subscription",
                customer,
                line_items: [{ price: priceId, quantity: 1 }],
                allow_promotion_codes: true,
                adaptive_pricing: { enabled: true },
                success_url: `${frontend}/account?checkout=${uniqueId}`,
                cancel_url: `${frontend}/account/billing`,
                subscription_data: {
                    // trial_period_days is in days - eg 7 days
                    ...(params.allowTrial ? { trial_period_days: 7 } : {}),
                    metadata: {
                        service: STRIPE_SERVICE_METADATA,
                        billing: params.body.billing,
                        period: params.body.period,
                        uniqueId,
                        userId: params.userId,
                        organizationId: params.organizationId,
                        ...browserSignalMetadata,
                    },
                },
                metadata: {
                    service: STRIPE_SERVICE_METADATA,
                    uniqueId,
                    organizationId: params.organizationId,
                },
            });

            return { url: session.url ?? undefined };
        } catch (error) {
            if (error instanceof UserValidationError) {
                throw error;
            }
            this.rethrowStripeAsValidation(error);
        }
    }

    async createBillingPortalSession(organizationId: string, authUserId?: string): Promise<string> {
        const customer = await this.createOrGetCustomer(organizationId);
        const contact = await this.resolveBillingContact(organizationId, authUserId);
        await this.syncStripeCustomerProfile(customer, contact);
        const session = await getStripeClient().billingPortal.sessions.create({
            customer,
            return_url: `${this.frontendUrl()}/account/billing`,
        });
        return session.url;
    }

    /** True when the workspace has a persisted subscription row for this checkout (or any paid row after sync). */
    private async isCheckoutConfirmedInDb(
        organizationId: string,
        checkoutId: string
    ): Promise<boolean> {
        const byIdentifier = await this.subscriptionRepository.checkSubscriptionByIdentifier(
            organizationId,
            checkoutId
        );
        if (byIdentifier) return true;
        const row = await this.subscriptionRepository.getSubscriptionByOrganizationId(organizationId);
        return row != null;
    }

    /**
     * Poll checkout completion after redirect.
     * 0 = pending, 1 = payment failed / canceled, 2 = subscription active in DB.
     */
    async checkCheckoutStatus(
        organizationId: string,
        checkoutId: string
    ): Promise<CheckoutPollStatus> {
        const globalRow = await this.subscriptionRepository.getSubscriptionByIdentifier(checkoutId);
        if (globalRow) {
            return { status: 2, organizationId: globalRow.organization_id };
        }

        if (!organizationId.trim()) {
            return { status: 0 };
        }

        if (await this.isCheckoutConfirmedInDb(organizationId, checkoutId)) {
            return { status: 2, organizationId };
        }

        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        const customerId = org?.stripe_customer_id;
        if (!customerId) return { status: 0 };

        const stripe = getStripeClient();

        let pendingSessionOrgId: string | undefined;
        try {
            const sessions = await stripe.checkout.sessions.list({
                customer: customerId,
                limit: 20,
            });
            const session = sessions.data.find((s) => s.metadata?.uniqueId === checkoutId);
            const sessionOrgId =
                typeof session?.metadata?.organizationId === "string" ?
                    session.metadata.organizationId.trim()
                :   undefined;
            if (sessionOrgId) {
                pendingSessionOrgId = sessionOrgId;
            }
            if (session?.status === "expired") {
                return { status: 1, ...(sessionOrgId ? { organizationId: sessionOrgId } : {}) };
            }
            const sessionPaid =
                session?.payment_status === "paid" || session?.status === "complete";
            if (session && sessionPaid && !session.subscription) {
                const launchProduct = session.metadata?.[STRIPE_METADATA_LAUNCH_SHOWCASE_PRODUCT];
                if (
                    typeof launchProduct === "string" &&
                    LAUNCH_SHOWCASE_PRODUCTS.has(launchProduct as LaunchShowcaseStripeProduct)
                ) {
                    const resolvedOrgId = sessionOrgId ?? organizationId;
                    const entryIdRaw = session.metadata?.[STRIPE_METADATA_LAUNCH_SHOWCASE_ENTRY_ID];
                    const entryId =
                        typeof entryIdRaw === "string" && entryIdRaw.trim()
                            ? entryIdRaw.trim()
                            : undefined;
                    if (this.launchShowcaseBillingService && resolvedOrgId) {
                        if (
                            entryId &&
                            (await this.launchShowcaseBillingService.isLaunchCheckoutFulfilled({
                                organizationId: resolvedOrgId,
                                product: launchProduct as LaunchShowcaseStripeProduct,
                                entryId,
                            }))
                        ) {
                            return {
                                status: 2,
                                organizationId: resolvedOrgId,
                            };
                        }
                        try {
                            await this.launchShowcaseBillingService.applyLaunchShowcaseCheckoutProduct({
                                organizationId: resolvedOrgId,
                                product: launchProduct as LaunchShowcaseStripeProduct,
                                entryId,
                            });
                        } catch (error) {
                            logger.warn({
                                msg: "checkCheckoutStatus: failed to apply launch showcase checkout (webhook may not have run)",
                                organizationId: resolvedOrgId,
                                checkoutId,
                                launchProduct,
                                entryId,
                                error: error instanceof Error ? error.message : String(error),
                            });
                            return {
                                status: 0,
                                organizationId: resolvedOrgId,
                            };
                        }
                    }
                    return {
                        status: 2,
                        organizationId: resolvedOrgId,
                    };
                }
            }
            if (session && sessionPaid && session.subscription) {
                const subId =
                    typeof session.subscription === "string"
                        ? session.subscription
                        : session.subscription.id;
                const sub = await stripe.subscriptions.retrieve(subId);
                await this.syncSubscriptionFromStripe(sub, {
                    uniqueId: checkoutId,
                    service: STRIPE_SERVICE_METADATA,
                    organizationId:
                        session.metadata?.organizationId ?? organizationId,
                    ...(typeof session.metadata?.billing === "string"
                        ? { billing: session.metadata.billing }
                        : {}),
                    ...(typeof session.metadata?.period === "string"
                        ? { period: session.metadata.period }
                        : {}),
                });
                if (await this.isCheckoutConfirmedInDb(organizationId, checkoutId)) {
                    return { status: 2, organizationId };
                }
            }
        } catch (error) {
            logger.warn({
                msg: "checkCheckoutStatus: checkout session lookup failed",
                organizationId,
                checkoutId,
                error: error instanceof Error ? error.message : String(error),
            });
        }

        const subs = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 20 });
        const match = subs.data.find((s) => s.metadata?.uniqueId === checkoutId);
        if (match?.canceled_at) return { status: 1 };
        if (match && (match.status === "active" || match.status === "trialing")) {
            try {
                await this.syncSubscriptionFromStripe(match, { uniqueId: checkoutId });
            } catch (error) {
                logger.warn({
                    msg: "checkCheckoutStatus: failed to sync subscription from Stripe",
                    organizationId,
                    checkoutId,
                    error: error instanceof Error ? error.message : String(error),
                });
            }
            if (await this.isCheckoutConfirmedInDb(organizationId, checkoutId)) {
                return { status: 2, organizationId };
            }
            const syncedRow =
                await this.subscriptionRepository.getSubscriptionByIdentifier(checkoutId);
            if (syncedRow) {
                return { status: 2, organizationId: syncedRow.organization_id };
            }
        }

        if (pendingSessionOrgId) {
            return { status: 0, organizationId: pendingSessionOrgId };
        }

        return { status: 0 };
    }

    async checkDiscountEligible(customerId: string | null | undefined): Promise<boolean> {
        const couponId = (config.stripe as { discountCouponId?: string }).discountCouponId?.trim();
        if (!couponId || !customerId) return false;

        const stripe = getStripeClient();
        const charges = await stripe.charges.list({ customer: customerId, limit: 1 });
        if (!charges.data.some((c) => c.amount > 1000)) return false;

        const subs = await stripe.subscriptions.list({
            customer: customerId,
            status: "all",
            expand: ["data.discounts"],
            limit: 10,
        });
        const active = subs.data.find((s) => s.status === "active" || s.status === "trialing");
        if (!active) return false;

        const interval = active.items.data[0]?.price?.recurring?.interval;
        if (interval === "year") return false;
        const discounts = active.discounts ?? [];
        if (discounts.length > 0) return false;

        return true;
    }

    async applyRetentionDiscount(customerId: string): Promise<boolean> {
        const couponId = (config.stripe as { discountCouponId?: string }).discountCouponId?.trim();
        if (!couponId) return false;
        const eligible = await this.checkDiscountEligible(customerId);
        if (!eligible) return false;

        const stripe = getStripeClient();
        const subs = await stripe.subscriptions.list({
            customer: customerId,
            status: "all",
            limit: 10,
        });
        const active = subs.data.find((s) => s.status === "active" || s.status === "trialing");
        if (!active) return false;

        await stripe.subscriptions.update(active.id, {
            discounts: [{ coupon: couponId }],
        });
        return true;
    }

    async finishTrial(customerId: string | null | undefined): Promise<FinishTrialResult> {
        if (!customerId?.trim()) {
            return { finished: false, message: "No Stripe customer for this workspace." };
        }

        const stripe = getStripeClient();
        const trialing = (
            await stripe.subscriptions.list({ customer: customerId, limit: 20 })
        ).data.filter((s) => s.status === "trialing");

        if (!trialing[0]?.id) {
            const openSubs = await this.listOpenStripeSubscriptions(customerId);
            const existing =
                this.pickOpenQuokSubscription(openSubs) ??
                this.pickOpenBillableSubscription(openSubs);
            if (existing?.status === "active") {
                await this.syncSubscriptionFromStripe(existing);
                return { finished: true };
            }
            return { finished: false, message: "No trialing subscription found for this workspace." };
        }

        const updated = await stripe.subscriptions.update(trialing[0].id, {
            trial_end: "now",
            expand: ["latest_invoice.payment_intent"],
        });
        await this.syncSubscriptionFromStripe(updated);
        return finishTrialResultFromSubscription(updated);
    }

    async isTrialConversionFinished(customerId: string | null | undefined): Promise<boolean> {
        if (!customerId?.trim()) return false;

        const openSubs = await this.listOpenStripeSubscriptions(customerId);
        const sub =
            this.pickOpenQuokSubscription(openSubs) ??
            this.pickOpenBillableSubscription(openSubs);
        if (!sub) return false;
        return isTrialConversionFinishedStatus(sub.status);
    }

    async retryOpenSubscriptionInvoice(
        customerId: string | null | undefined
    ): Promise<RetryOpenInvoiceResult> {
        if (!customerId?.trim()) {
            return { paid: false, message: "No Stripe customer for this workspace." };
        }

        const stripe = getStripeClient();
        const openSubs = await this.listOpenStripeSubscriptions(customerId);
        const sub =
            this.pickOpenQuokSubscription(openSubs) ??
            this.pickOpenBillableSubscription(openSubs);
        if (!sub) {
            return { paid: false, message: "No subscription found to bill." };
        }

        if (sub.status === "active") {
            return { paid: true };
        }

        const latestInvoice = sub.latest_invoice;
        const invoiceId =
            typeof latestInvoice === "string"
                ? latestInvoice
                : latestInvoice?.status === "open"
                  ? latestInvoice.id
                  : null;

        if (!invoiceId) {
            const retrieved = await stripe.subscriptions.retrieve(sub.id, {
                expand: ["latest_invoice.payment_intent"],
            });
            await this.syncSubscriptionFromStripe(retrieved);
            if (retrieved.status === "active") {
                return { paid: true };
            }
            return {
                paid: false,
                message: "No open invoice to retry.",
                finishTrial: finishTrialResultFromSubscription(retrieved),
            };
        }

        try {
            await stripe.invoices.pay(invoiceId);
        } catch (error) {
            logger.warn({
                msg: "retryOpenSubscriptionInvoice: invoices.pay failed",
                customerId,
                invoiceId,
                error: error instanceof Error ? error.message : String(error),
            });
            const retrieved = await stripe.subscriptions.retrieve(sub.id, {
                expand: ["latest_invoice.payment_intent"],
            });
            await this.syncSubscriptionFromStripe(retrieved);
            return {
                paid: false,
                message: "Payment could not be completed. Update your payment method and try again.",
                finishTrial: finishTrialResultFromSubscription(retrieved),
            };
        }

        const retrieved = await stripe.subscriptions.retrieve(sub.id, {
            expand: ["latest_invoice.payment_intent"],
        });
        await this.syncSubscriptionFromStripe(retrieved);
        if (retrieved.status === "active") {
            return { paid: true };
        }
        return {
            paid: false,
            message: "Payment is still pending or requires action.",
            finishTrial: finishTrialResultFromSubscription(retrieved),
        };
    }

    async previewProration(
        organizationId: string,
        body: Pick<BillingSubscribeBody, "billing" | "period">
    ): Promise<{ price: number }> {
        const customer = await this.createOrGetCustomer(organizationId);
        const priceId = await this.resolvePriceId(body.billing, body.period, undefined, {
            allowAutoCreate: false,
        });
        const stripe = getStripeClient();
        const prorationDate = Math.floor(Date.now() / 1000);

        const subs = await stripe.subscriptions.list({ customer, status: "all", limit: 20 });
        const current = subs.data.find((s) => s.status === "active" || s.status === "trialing");
        if (!current?.items.data[0]?.id) return { price: 0 };

        try {
            const preview = await stripe.invoices.createPreview({
                customer,
                subscription: current.id,
                subscription_details: {
                    proration_behavior: "create_prorations",
                    items: [
                        {
                            id: current.items.data[0].id,
                            price: priceId,
                            quantity: 1,
                        },
                    ],
                    proration_date: prorationDate,
                },
            });
            const amountCents = preview.amount_due ?? preview.amount_remaining ?? 0;
            return { price: amountCents > 0 ? amountCents / 100 : 0 };
        } catch (error) {
            logger.warn({
                msg: "previewProration: Stripe invoice preview failed",
                organizationId,
                billing: body.billing,
                period: body.period,
                error: error instanceof Error ? error.message : String(error),
            });
            return { price: 0 };
        }
    }

    private resolveCancelAtFromStripe(subscription: Stripe.Subscription): string | null {
        if (subscription.cancel_at) {
            return new Date(subscription.cancel_at * 1000).toISOString();
        }
        const periodEnd = (subscription as Stripe.Subscription & { current_period_end?: number })
            .current_period_end;
        if (subscription.cancel_at_period_end && periodEnd) {
            return new Date(periodEnd * 1000).toISOString();
        }
        return null;
    }

    private async listOpenStripeSubscriptions(customer: string): Promise<Stripe.Subscription[]> {
        const stripe = getStripeClient();
        const { data } = await stripe.subscriptions.list({
            customer,
            status: "all",
            expand: ["data.latest_invoice"],
            limit: 20,
        });
        return data.filter(
            (s) => s.status !== "canceled" && s.status !== "incomplete_expired"
        );
    }

    private isBillableStripeStatus(status: Stripe.Subscription.Status): boolean {
        return status === "active" || status === "trialing" || status === "past_due";
    }

    private isSubscriptionPaymentBillingStatus(status: Stripe.Subscription.Status): boolean {
        return (
            status === "active" ||
            status === "trialing" ||
            status === "past_due" ||
            status === "unpaid" ||
            status === "incomplete"
        );
    }

    private pickSubscriptionForPaymentBilling(
        subs: Stripe.Subscription[]
    ): Stripe.Subscription | undefined {
        return (
            subs.find(
                (s) =>
                    this.isSubscriptionPaymentBillingStatus(s.status) &&
                    s.metadata?.service === STRIPE_SERVICE_METADATA &&
                    this.tierFromMetadata(s.metadata) != null
            ) ?? subs.find((s) => this.isSubscriptionPaymentBillingStatus(s.status))
        );
    }

    private pickSubscriptionScheduledToCancel(
        subs: Stripe.Subscription[]
    ): Stripe.Subscription | undefined {
        return subs.find(
            (s) =>
                this.isBillableStripeStatus(s.status) &&
                (s.cancel_at_period_end || s.cancel_at != null)
        );
    }

    private pickOpenBillableSubscription(
        subs: Stripe.Subscription[]
    ): Stripe.Subscription | undefined {
        return subs.find((s) => this.isBillableStripeStatus(s.status));
    }

    private pickOpenQuokSubscription(
        subs: Stripe.Subscription[]
    ): Stripe.Subscription | undefined {
        return subs.find(
            (s) =>
                this.isBillableStripeStatus(s.status) &&
                s.metadata?.service === STRIPE_SERVICE_METADATA &&
                this.tierFromMetadata(s.metadata) != null
        );
    }

    private hasScheduledCancellationInDb(
        dbRow: OrganizationSubscriptionRow | null | undefined
    ): boolean {
        return Boolean(dbRow?.cancel_at?.trim());
    }

    /** Matches billing UI: subscription may live on another workspace in the same account. */
    private async resolveBillingSubscription(
        organizationId: string,
        authUserId?: string
    ): Promise<{ billingOrgId: string; dbRow: OrganizationSubscriptionRow | null }> {
        const dbRow = await this.subscriptionService.getEffectiveSubscription(
            organizationId,
            authUserId
        );
        return {
            billingOrgId: dbRow?.organization_id ?? organizationId,
            dbRow,
        };
    }

    private async clearSubscriptionCancelAtInDb(
        billingOrgId: string,
        dbRow: OrganizationSubscriptionRow
    ): Promise<void> {
        const tier = dbRow.subscription_tier;
        if (!isPaidSubscriptionTier(tier)) return;

        const org = await this.subscriptionRepository.getOrganizationBilling(billingOrgId);
        await this.subscriptionService.createOrUpdateFromStripe({
            organizationId: billingOrgId,
            isTrialing: Boolean(org?.is_trialing),
            identifier: dbRow.identifier?.trim() || dbRow.id,
            subscriptionTier: tier,
            period: dbRow.period as SubscriptionPeriod,
            channelsPerWorkspace:
                dbRow.channels_per_workspace ?? pricing[tier].channel_per_workspace,
            cancelAt: null,
            currentPeriodStart: dbRow.current_period_start ?? null,
            currentPeriodEnd: dbRow.current_period_end ?? null,
        });
    }

    async reactivateSubscription(
        organizationId: string,
        authUserId?: string
    ): Promise<{
        id: string;
        cancelAt?: Date;
    }> {
        const { billingOrgId, dbRow } = await this.resolveBillingSubscription(
            organizationId,
            authUserId
        );
        const customer = await this.createOrGetCustomer(billingOrgId);
        const uniqueId = makeId(10);
        const stripe = getStripeClient();
        const openSubs = await this.listOpenStripeSubscriptions(customer);
        const dbScheduled = this.hasScheduledCancellationInDb(dbRow);

        const sub =
            this.pickSubscriptionScheduledToCancel(openSubs) ??
            (dbScheduled ? this.pickOpenBillableSubscription(openSubs) : undefined);

        if (!sub) {
            if (dbScheduled && dbRow) {
                await this.clearSubscriptionCancelAtInDb(billingOrgId, dbRow);
                return { id: uniqueId };
            }
            throw new UserValidationError(
                "No subscription scheduled for cancellation was found. Refresh the page or contact support."
            );
        }

        const updated = await stripe.subscriptions.update(sub.id, {
            cancel_at_period_end: false,
            metadata: { ...sub.metadata, service: STRIPE_SERVICE_METADATA, uniqueId },
        });
        await this.syncSubscriptionFromStripe(updated);
        const cancelAtIso = this.resolveCancelAtFromStripe(updated);
        return {
            id: uniqueId,
            cancelAt: cancelAtIso ? new Date(cancelAtIso) : undefined,
        };
    }

    async setSubscriptionCancelAtPeriodEnd(
        organizationId: string,
        authUserId?: string
    ): Promise<{
        id: string;
        cancelAt?: Date;
    }> {
        const { billingOrgId } = await this.resolveBillingSubscription(organizationId, authUserId);
        const customer = await this.createOrGetCustomer(billingOrgId);
        const stripe = getStripeClient();
        const uniqueId = makeId(10);

        const subs = await this.listOpenStripeSubscriptions(customer);
        const sub = this.pickOpenBillableSubscription(subs);
        if (!sub) {
            throw new UserValidationError("No active subscription found");
        }

        const latestInvoice = sub.latest_invoice as Stripe.Invoice | null;
        const hasFailedPayment =
            sub.status === "past_due" ||
            latestInvoice?.status === "open" ||
            latestInvoice?.status === "uncollectible";

        if (hasFailedPayment) {
            await stripe.subscriptions.cancel(sub.id);
            await this.subscriptionService.deleteSubscriptionForCustomer(customer);
            return { id: uniqueId, cancelAt: new Date() };
        }

        const updated = await stripe.subscriptions.update(sub.id, {
            cancel_at_period_end: true,
            metadata: { service: STRIPE_SERVICE_METADATA, uniqueId },
        });
        await this.syncSubscriptionFromStripe(updated);
        const cancelAtIso = this.resolveCancelAtFromStripe(updated);
        return {
            id: uniqueId,
            cancelAt: cancelAtIso ? new Date(cancelAtIso) : undefined,
        };
    }

    async createEmbeddedCheckout(params: {
        organizationId: string;
        userId: string;
        body: BillingSubscribeBody;
        allowTrial: boolean;
        cloudTrialBrowserSignalId?: string | null;
    }): Promise<{ clientSecret?: string }> {
        // Customer lookup and price assert are independent Stripe round-trips — overlap them.
        const [customer, priceId] = await Promise.all([
            this.createOrGetCustomer(params.organizationId),
            this.resolvePriceId(
                params.body.billing,
                params.body.period,
                params.body.stripePriceId
            ),
        ]);
        const uniqueId = makeId(12);
        const browserSignalMetadata = this.cloudTrialBrowserStripeMetadata(
            params.cloudTrialBrowserSignalId
        );
        const frontend = this.frontendUrl();
        if (!frontend) {
            throw new UserValidationError(
                "FRONTEND_DOMAIN_URL is not configured. Set it in the backend env for checkout redirect URLs."
            );
        }

        try {
            const stripe = getStripeClient();
            const session = await stripe.checkout.sessions.create({
                // Custom Payment Element checkout (initCheckoutElementsSdk on the web app).
                ui_mode: "elements",
                mode: "subscription",
                currency: "usd",
                customer,
                line_items: [{ price: priceId, quantity: 1 }],
                allow_promotion_codes: true,
                adaptive_pricing: { enabled: true },
                return_url: `${frontend}/account?checkout=${uniqueId}`,
                subscription_data: {
                    ...(params.allowTrial ? { trial_period_days: 7 } : {}),
                    metadata: {
                        service: STRIPE_SERVICE_METADATA,
                        billing: params.body.billing,
                        period: params.body.period,
                        uniqueId,
                        userId: params.userId,
                        organizationId: params.organizationId,
                        ...browserSignalMetadata,
                    },
                },
                metadata: {
                    service: STRIPE_SERVICE_METADATA,
                    uniqueId,
                    organizationId: params.organizationId,
                },
            });

            const clientSecret = session.client_secret?.trim();
            if (!clientSecret) {
                throw new UserValidationError(
                    "Stripe did not return a checkout client secret. Confirm your Stripe API version supports ui_mode elements."
                );
            }
            return { clientSecret };
        } catch (error) {
            if (error instanceof UserValidationError) {
                throw error;
            }
            this.rethrowStripeAsValidation(error);
        }
    }

    async createEmbeddedPaymentMethodSetupSession(params: {
        organizationId: string;
        authUserId?: string;
    }): Promise<{ clientSecret: string }> {
        const customer = await this.createOrGetCustomer(params.organizationId);
        const contact = await this.resolveBillingContact(
            params.organizationId,
            params.authUserId
        );
        await this.syncStripeCustomerProfile(customer, contact);
        const frontend = this.frontendUrl();
        if (!frontend) {
            throw new UserValidationError(
                "FRONTEND_DOMAIN_URL is not configured. Set it in the backend env for checkout redirect URLs."
            );
        }

        try {
            const stripe = getStripeClient();
            const session = await stripe.checkout.sessions.create({
                ui_mode: "elements",
                mode: "setup",
                currency: "usd",
                customer,
                adaptive_pricing: { enabled: true },
                return_url: `${frontend}/account/billing?paymentMethod=updated`,
                metadata: {
                    service: STRIPE_SERVICE_METADATA,
                    organizationId: params.organizationId,
                },
            });

            const clientSecret = session.client_secret?.trim();
            if (!clientSecret) {
                throw new UserValidationError(
                    "Stripe did not return a checkout client secret. Confirm your Stripe API version supports ui_mode elements."
                );
            }
            return { clientSecret };
        } catch (error) {
            if (error instanceof UserValidationError) {
                throw error;
            }
            this.rethrowStripeAsValidation(error);
        }
    }

    async resolveSubscriptionPaymentBillingFlags(
        organizationId: string,
        authUserId?: string
    ): Promise<{
        subscriptionPaymentStatus: SubscriptionPaymentBillingStatus | null;
        requiresPaymentUpdate: boolean;
    }> {
        const { billingOrgId } = await this.resolveBillingSubscription(organizationId, authUserId);
        const org = await this.subscriptionRepository.getOrganizationBilling(billingOrgId);
        const customerId = org?.stripe_customer_id?.trim();
        if (!customerId) {
            return { subscriptionPaymentStatus: null, requiresPaymentUpdate: false };
        }

        try {
            const openSubs = await this.listOpenStripeSubscriptions(customerId);
            const sub = this.pickSubscriptionForPaymentBilling(openSubs);
            if (!sub) {
                return { subscriptionPaymentStatus: null, requiresPaymentUpdate: false };
            }

            const latestInvoice = sub.latest_invoice as Stripe.Invoice | null | undefined;
            const subscriptionPaymentStatus = this.mapSubscriptionPaymentBillingStatus(sub.status);
            const requiresPaymentUpdate =
                sub.status === "past_due" ||
                sub.status === "unpaid" ||
                (latestInvoice?.status === "open" && (latestInvoice.attempt_count ?? 0) > 0);

            return { subscriptionPaymentStatus, requiresPaymentUpdate };
        } catch (error) {
            logger.warn({
                msg: "resolveSubscriptionPaymentBillingFlags failed",
                organizationId: billingOrgId,
                error: error instanceof Error ? error.message : String(error),
            });
            return { subscriptionPaymentStatus: null, requiresPaymentUpdate: false };
        }
    }

    private mapSubscriptionPaymentBillingStatus(
        status: Stripe.Subscription.Status
    ): SubscriptionPaymentBillingStatus {
        switch (status) {
            case "active":
            case "past_due":
            case "trialing":
            case "unpaid":
            case "incomplete":
                return status;
            default:
                return "unknown";
        }
    }

    async listCharges(organizationId: string): Promise<
        Array<{
            id: string;
            amount: number;
            currency: string;
            created: number;
            status: string;
            refunded: boolean;
            amount_refunded: number;
            description: string | null;
            receipt_url: string | null;
            invoice: string | null;
            invoice_pdf: string | null;
        }>
    > {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (!org?.stripe_customer_id) return [];

        const stripe = getStripeClient();
        const charges = await stripe.charges.list({ customer: org.stripe_customer_id, limit: 100 });
        const chargeList = charges.data
            .filter((c) => c.status === "succeeded")
            .map((charge) => {
                const invoiceRef = (charge as Stripe.Charge & {
                    invoice?: string | Stripe.Invoice | null;
                }).invoice;
                return {
                    id: charge.id,
                    amount: charge.amount,
                    currency: charge.currency,
                    created: charge.created,
                    status: charge.status,
                    refunded: charge.refunded,
                    amount_refunded: charge.amount_refunded,
                    description: charge.description,
                    receipt_url: charge.receipt_url ?? null,
                    invoice:
                        typeof invoiceRef === "string"
                            ? invoiceRef
                            : (invoiceRef as Stripe.Invoice | null)?.id ?? null,
                };
            });

        const invoiceIds = chargeList
            .map((c) => c.invoice)
            .filter((id): id is string => Boolean(id));
        const invoicePdfMap: Record<string, string> = {};
        for (const invoiceId of invoiceIds) {
            try {
                const inv = await stripe.invoices.retrieve(invoiceId);
                if (inv.invoice_pdf) invoicePdfMap[invoiceId] = inv.invoice_pdf;
            } catch {
                /* ignore */
            }
        }

        return chargeList.map((charge) => ({
            ...charge,
            invoice_pdf:
                charge.invoice && invoicePdfMap[charge.invoice]
                    ? invoicePdfMap[charge.invoice]
                    : null,
        }));
    }

    async createLaunchShowcaseCheckout(params: {
        organizationId: string;
        userId: string;
        body: LaunchShowcaseCheckoutBody;
    }): Promise<{ url?: string; clientSecret?: string }> {
        if (!this.launchShowcaseBillingService) {
            throw new UserValidationError("Launch showcase billing is not configured");
        }
        const product = params.body.product;
        if (!LAUNCH_SHOWCASE_PRODUCTS.has(product)) {
            throw new UserValidationError("Unknown launch showcase product");
        }
        const priceId = configuredLaunchShowcaseStripePriceId(
            this.launchShowcaseStripePriceIds(),
            product,
            params.body.stripePriceId
        );
        if (!priceId) {
            throw new UserValidationError(
                `Stripe price is not configured for ${product}. Set STRIPE_PRICE_ID_${product.toUpperCase()} on the backend.`
            );
        }

        await this.launchShowcaseBillingService.assertLaunchShowcaseCheckoutProductAllowed(
            params.organizationId,
            product
        );

        const customer = await this.createOrGetCustomer(params.organizationId);
        const uniqueId = makeId(12);
        const frontend = this.frontendUrl();
        if (!frontend) {
            throw new UserValidationError(
                "FRONTEND_DOMAIN_URL is not configured. Set it in the backend env for checkout redirect URLs."
            );
        }

        const entryId = params.body.entryId?.trim();
        const billingTab =
            product === "credit_1" || product === "credit_200" ? "credits" : "launch";
        const listingLaunchCheckout =
            launchSkuForLaunchShowcaseProduct(product) != null && Boolean(entryId);
        const metadata: Stripe.Metadata = {
            service: STRIPE_SERVICE_METADATA,
            uniqueId,
            organizationId: params.organizationId,
            userId: params.userId,
            [STRIPE_METADATA_LAUNCH_SHOWCASE_PRODUCT]: product,
            ...(entryId ? { [STRIPE_METADATA_LAUNCH_SHOWCASE_ENTRY_ID]: entryId } : {}),
        };

        try {
            const stripe = getStripeClient();
            const session = await stripe.checkout.sessions.create({
                mode: "payment",
                customer,
                line_items: [{ price: priceId, quantity: 1 }],
                allow_promotion_codes: true,
                adaptive_pricing: { enabled: true },
                success_url: listingLaunchCheckout
                    ? `${frontend}/account/products?checkout=${uniqueId}&entryId=${encodeURIComponent(entryId!)}`
                    : `${frontend}/account/billing?tab=${billingTab}&checkout=${uniqueId}`,
                cancel_url: listingLaunchCheckout
                    ? `${frontend}/account/products?entryId=${encodeURIComponent(entryId!)}`
                    : `${frontend}/account/billing?tab=${billingTab}`,
                metadata,
            });
            const url = session.url?.trim();
            if (!url) {
                throw new UserValidationError("Stripe did not return a checkout URL");
            }
            return { url };
        } catch (error) {
            if (error instanceof UserValidationError) {
                throw error;
            }
            this.rethrowStripeAsValidation(error);
        }
    }

    private async handleLaunchShowcaseCheckoutSessionCompleted(session: Stripe.Checkout.Session): Promise<void> {
        if (!this.launchShowcaseBillingService) return;
        if (session.mode !== "payment") return;

        const metadata = session.metadata ?? {};
        if (metadata.service !== STRIPE_SERVICE_METADATA) return;

        const product = metadata[STRIPE_METADATA_LAUNCH_SHOWCASE_PRODUCT];
        if (typeof product !== "string" || !LAUNCH_SHOWCASE_PRODUCTS.has(product as LaunchShowcaseStripeProduct)) {
            return;
        }

        const organizationId =
            typeof metadata.organizationId === "string" ? metadata.organizationId.trim() : "";
        if (!organizationId) return;

        const entryIdRaw = metadata[STRIPE_METADATA_LAUNCH_SHOWCASE_ENTRY_ID];
        await this.launchShowcaseBillingService.applyLaunchShowcaseCheckoutProduct({
            organizationId,
            product: product as LaunchShowcaseStripeProduct,
            entryId: typeof entryIdRaw === "string" ? entryIdRaw : undefined,
        });
    }

    private async handlePaidSubscriptionInvoice(invoice: Stripe.Invoice): Promise<void> {
        if (!this.launchShowcaseBillingService) return;
        if ((invoice.amount_paid ?? 0) <= 0) return;

        const subscriptionRef = invoice.parent?.subscription_details?.subscription;
        const subscriptionId =
            typeof subscriptionRef === "string" ? subscriptionRef : subscriptionRef?.id;
        if (!subscriptionId) return;

        const stripe = getStripeClient();
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        if (subscription.metadata?.service !== STRIPE_SERVICE_METADATA) return;
        if (subscription.status === "trialing") return;

        const tier = this.tierFromMetadata(subscription.metadata);
        if (!tier) return;

        const organizationId =
            typeof subscription.metadata.organizationId === "string"
                ? subscription.metadata.organizationId.trim()
                : (await this.subscriptionRepository.getOrganizationByStripeCustomerId(
                      String(subscription.customer)
                  ))?.id;
        if (!organizationId) return;

        await this.launchShowcaseBillingService.tryGrantBundledLaunchFromPaidSubscription({
            organizationId,
            subscriptionTier: tier,
        });
    }

    async refundCharges(
        organizationId: string,
        chargeIds: string[]
    ): Promise<{ refunded: string[]; failed: string[] }> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (!org?.stripe_customer_id) {
            throw new UserValidationError("No payment customer found for this organization");
        }

        const stripe = getStripeClient();
        const refunded: string[] = [];
        const failed: string[] = [];
        for (const chargeId of chargeIds) {
            try {
                await stripe.refunds.create({ charge: chargeId });
                refunded.push(chargeId);
            } catch {
                failed.push(chargeId);
            }
        }
        return { refunded, failed };
    }

    async cancelSubscriptionImmediately(organizationId: string): Promise<{ cancelled: true }> {
        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (!org?.stripe_customer_id) {
            throw new UserValidationError("No payment customer found for this organization");
        }

        const stripe = getStripeClient();
        const subs = (
            await stripe.subscriptions.list({ customer: org.stripe_customer_id, status: "all", limit: 20 })
        ).data.filter((s) => s.status !== "canceled");

        if (!subs.length) {
            throw new UserValidationError("No active subscription found");
        }

        await stripe.subscriptions.cancel(subs[0].id);
        await this.subscriptionService.deleteSubscriptionForCustomer(org.stripe_customer_id);
        return { cancelled: true };
    }

    private tierFromMetadata(metadata: Stripe.Metadata | null | undefined): PaidSubscriptionTier | null {
        const billing = metadata?.billing;
        if (typeof billing === "string" && isPaidSubscriptionTier(billing)) {
            return billing;
        }
        return null;
    }

    private periodFromMetadata(metadata: Stripe.Metadata | null | undefined): SubscriptionPeriod {
        return metadata?.period === "YEARLY" ? "YEARLY" : "MONTHLY";
    }

    private cloudTrialBrowserStripeMetadata(
        signalId?: string | null
    ): Record<string, string> {
        const normalized = normalizeCloudTrialBrowserSignal(signalId);
        if (!normalized) return {};
        return { [STRIPE_METADATA_CLOUD_TRIAL_BROWSER_SIGNAL]: normalized };
    }

    private async resolveBrowserSignalForTrialConsumption(
        metadata: Stripe.Metadata,
        publicUserId: string | null
    ): Promise<string | null> {
        const fromMeta = normalizeCloudTrialBrowserSignal(
            typeof metadata[STRIPE_METADATA_CLOUD_TRIAL_BROWSER_SIGNAL] === "string"
                ? metadata[STRIPE_METADATA_CLOUD_TRIAL_BROWSER_SIGNAL]
                : null
        );
        if (fromMeta) return fromMeta;
        if (!publicUserId?.trim() || !this.trialBrowserService) return null;
        return this.trialBrowserService.getUserBrowserSignal(publicUserId);
    }

    /**
     * Aligns the local subscription row with Stripe (e.g. after Dashboard cancel or missed webhooks).
     * Soft-deletes the DB row when the customer has no open billable openquok subscription.
     */
    async reconcileSubscriptionWithStripe(
        organizationId: string,
        authUserId?: string
    ): Promise<void> {
        const { billingOrgId, dbRow } = await this.resolveBillingSubscription(
            organizationId,
            authUserId
        );
        const org = await this.subscriptionRepository.getOrganizationBilling(billingOrgId);
        const customerId = org?.stripe_customer_id?.trim();
        if (!customerId || dbRow?.is_lifetime) return;

        try {
            const openSubs = await this.listOpenStripeSubscriptions(customerId);
            const quokSub = this.pickOpenQuokSubscription(openSubs);

            if (quokSub) {
                await this.syncSubscriptionFromStripe(quokSub);
                return;
            }

            if (dbRow) {
                await this.subscriptionService.deleteSubscriptionForCustomer(customerId);
            }
        } catch (error) {
            logger.warn({
                msg: "reconcileSubscriptionWithStripe failed",
                organizationId: billingOrgId,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }

    async syncSubscriptionFromStripe(
        subscription: Stripe.Subscription,
        metadataOverrides?: Stripe.Metadata
    ): Promise<void> {
        const metadata = { ...subscription.metadata, ...metadataOverrides };
        if (metadata?.service !== STRIPE_SERVICE_METADATA) return;

        const tier = this.tierFromMetadata(metadata);
        if (!tier) return;

        const organizationIdRaw =
            typeof metadata.organizationId === "string"
                ? metadata.organizationId
                : (await this.subscriptionRepository.getOrganizationByStripeCustomerId(
                      String(subscription.customer)
                  ))?.id;
        const organizationId = organizationIdRaw?.trim();
        if (!organizationId) return;

        const org = await this.subscriptionRepository.getOrganizationBilling(organizationId);
        if (!org) {
            logger.warn({
                msg: "syncSubscriptionFromStripe: organization not found",
                organizationId,
                stripeSubscriptionId: subscription.id,
                stripeCustomerId: String(subscription.customer),
            });
            return;
        }

        const uniqueId =
            typeof metadata.uniqueId === "string" ? metadata.uniqueId : subscription.id;
        const period = this.periodFromMetadata(metadata);
        const isTrialing = subscription.status === "trialing";
        const publicUserId =
            typeof metadata.userId === "string" ? metadata.userId.trim() : "";
        const cancelAt = this.resolveCancelAtFromStripe(subscription);
        const cps =
            typeof (subscription as any)?.current_period_start === "number"
                ? new Date(((subscription as any).current_period_start as number) * 1000).toISOString()
                : null;
        const cpe =
            typeof (subscription as any)?.current_period_end === "number"
                ? new Date(((subscription as any).current_period_end as number) * 1000).toISOString()
                : null;

        await this.subscriptionService.createOrUpdateFromStripe({
            organizationId,
            isTrialing,
            identifier: uniqueId,
            subscriptionTier: tier,
            period,
            channelsPerWorkspace: pricing[tier].channel_per_workspace,
            cancelAt,
            currentPeriodStart: cps,
            currentPeriodEnd: cpe,
        });

        if (isTrialing && publicUserId) {
            const browserSignal = await this.resolveBrowserSignalForTrialConsumption(
                metadata,
                publicUserId
            );
            if (browserSignal) {
                await this.trialBrowserService?.recordBrowserTrialConsumption(
                    browserSignal,
                    publicUserId
                );
            }
        }
    }

    async handleWebhookEvent(event: Stripe.Event): Promise<void> {
        if (event.type === "customer.subscription.deleted") {
            const sub = event.data.object as Stripe.Subscription;
            const customerId =
                typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
            if (!customerId) return;

            const org =
                await this.subscriptionRepository.getOrganizationByStripeCustomerId(customerId);
            if (org) {
                await this.subscriptionService.deleteSubscriptionForCustomer(customerId);
            }
            return;
        }

        const objectMeta =
            event.data.object && typeof event.data.object === "object"
                ? (event.data.object as { metadata?: Stripe.Metadata }).metadata
                : undefined;

        if (
            objectMeta?.service !== STRIPE_SERVICE_METADATA &&
            event.type !== "invoice.payment_succeeded" &&
            event.type !== "checkout.session.completed"
        ) {
            return;
        }

        switch (event.type) {
            case "customer.subscription.created":
            case "customer.subscription.updated": {
                const sub = event.data.object as Stripe.Subscription;
                await this.syncSubscriptionFromStripe(sub);
                break;
            }
            case "invoice.payment_succeeded": {
                const invoice = event.data.object as Stripe.Invoice;
                await this.handlePaidSubscriptionInvoice(invoice);
                break;
            }
            case "checkout.session.completed": {
                const session = event.data.object as Stripe.Checkout.Session;
                await this.handleLaunchShowcaseCheckoutSessionCompleted(session);
                break;
            }
            default:
                break;
        }
    }
}
