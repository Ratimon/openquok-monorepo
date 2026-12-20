import { PAID_SUBSCRIPTION_TIERS, type PaidSubscriptionTier, type SubscriptionPeriod } from "openquok-common";

import { getEnvTrimmed } from "./envHelper";
import { stripePriceEnvKey } from "./stripePriceEnv";

// ---------------------------------------------------------------------------
// Workspace subscriptions (recurring)
// ---------------------------------------------------------------------------

export type StripePriceIdMap = Record<
    PaidSubscriptionTier,
    { monthly: string; yearly: string }
>;

/** Recurring subscription Stripe Price ids per tier and cadence. */
export function loadStripePriceIds(): StripePriceIdMap {
    const out = {} as StripePriceIdMap;
    for (const tier of PAID_SUBSCRIPTION_TIERS) {
        out[tier] = {
            monthly: getEnvTrimmed(stripePriceEnvKey(tier, "MONTHLY"), ""),
            yearly: getEnvTrimmed(stripePriceEnvKey(tier, "YEARLY"), ""),
        };
    }
    return out;
}

export function configuredStripePriceId(
    priceIds: StripePriceIdMap,
    tier: PaidSubscriptionTier,
    period: SubscriptionPeriod
): string | null {
    const row = priceIds[tier];
    const id = period === "MONTHLY" ? row.monthly : row.yearly;
    const trimmed = id?.trim();
    return trimmed ? trimmed : null;
}

// ---------------------------------------------------------------------------
// Launch showcase (one-time)
// ---------------------------------------------------------------------------

export type LaunchShowcaseStripeProduct =
    | "launch_standard"
    | "launch_premium"
    | "credit_1"
    | "credit_200";

export type LaunchShowcaseStripePriceIdMap = Record<LaunchShowcaseStripeProduct, string>;

const LAUNCH_SHOWCASE_ENV_BY_PRODUCT: Record<LaunchShowcaseStripeProduct, string> = {
    launch_standard: "STRIPE_PRICE_ID_LAUNCH_STANDARD",
    launch_premium: "STRIPE_PRICE_ID_LAUNCH_PREMIUM",
    credit_1: "STRIPE_PRICE_ID_CREDIT_1",
    credit_200: "STRIPE_PRICE_ID_CREDIT_200",
};

/** One-time launch listing and credit-pack Stripe Price ids. */
export function loadLaunchShowcaseStripePriceIds(): LaunchShowcaseStripePriceIdMap {
    const out = {} as LaunchShowcaseStripePriceIdMap;
    for (const product of Object.keys(LAUNCH_SHOWCASE_ENV_BY_PRODUCT) as LaunchShowcaseStripeProduct[]) {
        out[product] = getEnvTrimmed(LAUNCH_SHOWCASE_ENV_BY_PRODUCT[product], "");
    }
    return out;
}

export function configuredLaunchShowcaseStripePriceId(
    priceIds: LaunchShowcaseStripePriceIdMap,
    product: LaunchShowcaseStripeProduct,
    stripePriceIdFromClient?: string
): string | null {
    const fromClient = stripePriceIdFromClient?.trim();
    if (fromClient) return fromClient;
    const configured = priceIds[product]?.trim();
    return configured ? configured : null;
}

export function creditsForLaunchShowcaseProduct(product: LaunchShowcaseStripeProduct): number | null {
    if (product === "credit_1") return 1;
    if (product === "credit_200") return 200;
    return null;
}

export function launchSkuForLaunchShowcaseProduct(
    product: LaunchShowcaseStripeProduct
): "standard" | "premium" | null {
    if (product === "launch_standard") return "standard";
    if (product === "launch_premium") return "premium";
    return null;
}