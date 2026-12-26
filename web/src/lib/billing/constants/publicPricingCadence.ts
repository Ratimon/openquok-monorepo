import type { SubscriptionPeriod } from 'openquok-common';

import type { PublicPricingProductLine } from '$lib/billing/constants/publicPricingProductLines';

/** Marketing cadence on `/pricing` (subscriptions, one-time launch SKUs, or both). */
export type PublicPricingCadence = SubscriptionPeriod | 'ONE_TIME' | 'ALL';

/** One-time cadence — launch SKU cards only (no workspace subscription block). */
export function isPublicPricingLaunchView(
	cadence: PublicPricingCadence,
	_productLine: PublicPricingProductLine
): boolean {
	return cadence === 'ONE_TIME';
}

/** Hub “All” cadence — workspace subscriptions and one-time launch deals on one page. */
export function isPublicPricingSubscriptionPlusLaunchLayout(
	cadence: PublicPricingCadence,
	_productLine: PublicPricingProductLine
): boolean {
	return isPublicPricingCombinedCadence(cadence);
}

export function isPublicPricingCombinedCadence(cadence: PublicPricingCadence): boolean {
	return cadence === 'ALL';
}

export function subscriptionPeriodFromCadence(
	cadence: PublicPricingCadence,
	period: SubscriptionPeriod = 'MONTHLY'
): SubscriptionPeriod {
	if (cadence === 'YEARLY') return 'YEARLY';
	if (cadence === 'MONTHLY') return 'MONTHLY';
	if (cadence === 'ALL') return period;
	return 'MONTHLY';
}

/** One-time launch SKU section applies on hub and Launchpad product lines. */
export function showsPublicPricingLaunchDealsSection(productLine: PublicPricingProductLine): boolean {
	return productLine === 'all' || productLine === 'launchpad';
}

/** Social Scheduler and Auto Submit are subscription-only — hide the one-time cadence tab. */
export function allowsPublicPricingOneTimeCadence(productLine: PublicPricingProductLine): boolean {
	return showsPublicPricingLaunchDealsSection(productLine);
}