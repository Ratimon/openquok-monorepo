import type { PaidSubscriptionTier, SubscriptionPeriod } from 'openquok-common';

const STRIPE_PRICE_ID_SOLO_MONTHLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_MONTHLY ?? ''
).trim();
const STRIPE_PRICE_ID_SOLO_YEARLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_SOLO_YEARLY ?? ''
).trim();
const STRIPE_PRICE_ID_TEAM_MONTHLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_TEAM_MONTHLY ?? ''
).trim();
const STRIPE_PRICE_ID_TEAM_YEARLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_TEAM_YEARLY ?? ''
).trim();
const STRIPE_PRICE_ID_ULTIMATE_MONTHLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_ULTIMATE_MONTHLY ?? ''
).trim();
const STRIPE_PRICE_ID_ULTIMATE_YEARLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_ULTIMATE_YEARLY ?? ''
).trim();
const STRIPE_PRICE_ID_MAX_MONTHLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_MAX_MONTHLY ?? ''
).trim();
const STRIPE_PRICE_ID_MAX_YEARLY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_MAX_YEARLY ?? ''
).trim();

export type LaunchShowcaseCheckoutProduct =
	| 'launch_standard'
	| 'launch_premium'
	| 'credit_1'
	| 'credit_200';

const LAUNCH_SHOWCASE_STRIPE_PRICE_IDS: Record<LaunchShowcaseCheckoutProduct, string> = {
	launch_standard: String(import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_LAUNCH_STANDARD ?? '').trim(),
	launch_premium: String(import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_LAUNCH_PREMIUM ?? '').trim(),
	credit_1: String(import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_CREDIT_1 ?? '').trim(),
	credit_200: String(import.meta.env.VITE_PUBLIC_STRIPE_PRICE_ID_CREDIT_200 ?? '').trim()
};

const PRICE_IDS: Record<PaidSubscriptionTier, Record<SubscriptionPeriod, string>> = {
	SOLO: { MONTHLY: STRIPE_PRICE_ID_SOLO_MONTHLY, YEARLY: STRIPE_PRICE_ID_SOLO_YEARLY },
	TEAM: { MONTHLY: STRIPE_PRICE_ID_TEAM_MONTHLY, YEARLY: STRIPE_PRICE_ID_TEAM_YEARLY },
	ULTIMATE: { MONTHLY: STRIPE_PRICE_ID_ULTIMATE_MONTHLY, YEARLY: STRIPE_PRICE_ID_ULTIMATE_YEARLY },
	MAX: { MONTHLY: STRIPE_PRICE_ID_MAX_MONTHLY, YEARLY: STRIPE_PRICE_ID_MAX_YEARLY }
};

/** Stripe publishable key for optional client-side Stripe.js usage. */
export const STRIPE_PUBLISHABLE_KEY = String(
	import.meta.env.VITE_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ''
).trim();

/** Price and checkout integration currency (USD-primary catalog; local currency is opt-in at checkout). */
export const STRIPE_CHECKOUT_INTEGRATION_CURRENCY = 'usd';

/** Resolve Dashboard `price_…` id for a tier and billing cadence. */
export function stripePriceIdForTier(
	tier: PaidSubscriptionTier,
	period: SubscriptionPeriod
): string | null {
	const id = PRICE_IDS[tier]?.[period]?.trim();
	return id ? id : null;
}

/** One-time launch showcase Stripe Price id (`price_…`). */
export function launchShowcaseStripePriceId(product: LaunchShowcaseCheckoutProduct): string | null {
	const id = LAUNCH_SHOWCASE_STRIPE_PRICE_IDS[product]?.trim();
	return id ? id : null;
}
