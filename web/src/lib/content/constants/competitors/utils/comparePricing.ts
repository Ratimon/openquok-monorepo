import type {
	ComparePricingPlan,
	ComparePricingUnit,
	CompareProductSlug
} from '$lib/content/constants/competitors/types';
import { planLimitsForTier } from 'openquok-common';

/** Buffer marginal volume bands (USD / channel / month, monthly billing list). Verified Nov 2025 pricing. */
const BUFFER_ESSENTIALS_VOLUME_BANDS = [
	{ throughChannel: 10, monthlyUsd: 6 },
	{ throughChannel: 25, monthlyUsd: 4 },
	{ throughChannel: 50, monthlyUsd: 3 },
	{ throughChannel: Number.POSITIVE_INFINITY, monthlyUsd: 1 }
] as const;

const BUFFER_TEAM_VOLUME_BANDS = [
	{ throughChannel: 10, monthlyUsd: 12 },
	{ throughChannel: 25, monthlyUsd: 4 },
	{ throughChannel: 50, monthlyUsd: 3 },
	{ throughChannel: Number.POSITIVE_INFINITY, monthlyUsd: 2 }
] as const;

/** Annual billing on Buffer is “save 2 months” — monthly equivalent = list subtotal × 10/12. */
const BUFFER_ANNUAL_MONTHLY_EQUIVALENT_FACTOR = 10 / 12;

function sumBufferMarginalMonthlyList(
	channelCount: number,
	bands: readonly { throughChannel: number; monthlyUsd: number }[]
): number {
	if (channelCount < 1) return 0;

	let total = 0;
	let previousCap = 0;
	for (const band of bands) {
		const capped = Math.min(channelCount, band.throughChannel);
		const channelsInBand = capped - previousCap;
		if (channelsInBand > 0) {
			total += channelsInBand * band.monthlyUsd;
		}
		previousCap = band.throughChannel;
		if (channelCount <= band.throughChannel) {
			break;
		}
	}
	return total;
}

function resolveBufferVolumeBands(planName: string) {
	const normalized = planName.toLowerCase();
	if (normalized.includes('team')) {
		return BUFFER_TEAM_VOLUME_BANDS;
	}
	if (normalized.includes('essentials')) {
		return BUFFER_ESSENTIALS_VOLUME_BANDS;
	}
	return null;
}

/** Buffer paid-plan monthly total with marginal volume tiers (monthly billing list, before annual discount). */
export function bufferMarginalMonthlyListTotal(channelCount: number, planName: string): number | null {
	const bands = resolveBufferVolumeBands(planName);
	if (!bands) {
		return null;
	}
	return sumBufferMarginalMonthlyList(channelCount, bands);
}

/** Monthly equivalent when paying Buffer annually (matches buffer.com yearly toggle). */
export function bufferAnnualBillingMonthlyEquivalent(channelCount: number, planName: string): number | null {
	const list = bufferMarginalMonthlyListTotal(channelCount, planName);
	if (list == null) {
		return null;
	}
	return Math.round(list * BUFFER_ANNUAL_MONTHLY_EQUIVALENT_FACTOR * 100) / 100;
}

function scaleBufferPlansToChannelTotal(
	plans: ComparePricingPlan[],
	channelCount: number
): ComparePricingPlan[] {
	return plans.map((plan) => {
		if (plan.monthlyPrice == null || plan.monthlyPrice === 0) {
			return { ...plan };
		}

		const listSubtotal = bufferMarginalMonthlyListTotal(channelCount, plan.name);
		if (listSubtotal == null) {
			return { ...plan };
		}

		const monthlyEquivalent = bufferAnnualBillingMonthlyEquivalent(channelCount, plan.name) ?? listSubtotal;
		const yearlyBilled = Math.round(listSubtotal * 10 * 100) / 100;

		return {
			...plan,
			monthlyPrice: monthlyEquivalent,
			footnote: `${channelCount} channels · ~$${formatUsd(yearlyBilled)} billed yearly (save 2 months) · volume tiers above 10 channels`
		};
	});
}

/** Connected social accounts included on OpenQuok Solo (baseline for compare pricing). */
export function getOpenQuokSoloCompareChannelCount(): number {
	const solo = planLimitsForTier('SOLO');
	return Math.max(0, solo.workspaces) * Math.max(0, solo.channel_per_workspace);
}

export function resolveComparePricingDefaultChannelCount(
	productASlug: CompareProductSlug,
	productBSlug: CompareProductSlug,
	leftPricingUnit: ComparePricingUnit,
	rightPricingUnit: ComparePricingUnit
): number {
	if (
		productASlug === 'openquok' ||
		productBSlug === 'openquok' ||
		leftPricingUnit === 'per_channel' ||
		rightPricingUnit === 'per_channel'
	) {
		return getOpenQuokSoloCompareChannelCount();
	}
	return 1;
}

export function comparePricingNeedsChannelContext(
	leftPricingUnit: ComparePricingUnit,
	rightPricingUnit: ComparePricingUnit
): boolean {
	return leftPricingUnit === 'per_channel' || rightPricingUnit === 'per_channel';
}

function formatUsd(amount: number): string {
	return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** Public list-price formatting for compare and alternatives hub cards. */
export function formatCompareListPriceUsd(amount: number): string {
	return `$${formatUsd(amount)}`;
}

function formatAlternativesHubPriceSpan(low: number, high: number, suffix: '/mo' | ' one-time'): string {
	const lowLabel = formatCompareListPriceUsd(low);
	if (low === high) {
		return suffix === '/mo' ? `${lowLabel}/mo` : `${lowLabel}${suffix}`;
	}
	return `${lowLabel}–${formatCompareListPriceUsd(high)}${suffix}`;
}

/** Lowest–highest public package prices for alternatives hub cards. */
export function formatAlternativesHubPriceRange(plans: ComparePricingPlan[]): string {
	const oneTimePlans = plans.filter((plan) => plan.pricePeriod === 'one_time');
	const recurringPlans = plans.filter((plan) => (plan.pricePeriod ?? 'monthly') !== 'one_time');

	const numericPrices = (source: ComparePricingPlan[]) =>
		source.map((plan) => plan.monthlyPrice).filter((price): price is number => price != null);

	if (oneTimePlans.length > 0 && recurringPlans.length === 0) {
		const prices = numericPrices(oneTimePlans);
		if (prices.length === 0) return 'Custom pricing';
		return formatAlternativesHubPriceSpan(
			Math.min(...prices),
			Math.max(...prices),
			' one-time'
		);
	}

	const prices = numericPrices(recurringPlans.length > 0 ? recurringPlans : plans);
	if (prices.length === 0) return 'Custom pricing';
	return formatAlternativesHubPriceSpan(Math.min(...prices), Math.max(...prices), '/mo');
}

/** Scale per-channel list prices to a total monthly estimate for `channelCount` accounts. */
export function scaleComparePlansToChannelTotal(
	plans: ComparePricingPlan[],
	unit: ComparePricingUnit,
	channelCount: number,
	productSlug?: CompareProductSlug
): ComparePricingPlan[] {
	if (unit !== 'per_channel' || channelCount < 1) {
		return plans.map((plan) => ({ ...plan }));
	}

	if (productSlug === 'buffer') {
		return scaleBufferPlansToChannelTotal(plans, channelCount);
	}

	return plans.map((plan) => {
		if (plan.monthlyPrice == null) {
			return { ...plan };
		}
		if (plan.monthlyPrice === 0) {
			return {
				...plan,
				footnote: plan.footnote ?? 'Free tier · see plan limits on the vendor site'
			};
		}

		const perChannel = plan.monthlyPrice;
		const total = perChannel * channelCount;
		const scaledFootnote = `${channelCount} channels × $${formatUsd(perChannel)}/channel / mo · list rate; volume tiers may reduce total`;

		return {
			...plan,
			monthlyPrice: total,
			footnote: scaledFootnote
		};
	});
}

/** Express flat workspace pricing as an approximate per-channel monthly rate. */
export function expressFlatComparePlansPerChannel(
	plans: ComparePricingPlan[],
	unit: ComparePricingUnit,
	channelCount: number
): ComparePricingPlan[] {
	if (unit !== 'flat' || channelCount < 1) {
		return plans.map((plan) => ({ ...plan }));
	}

	return plans.map((plan) => {
		if (plan.monthlyPrice == null) {
			return { ...plan };
		}
		const perChannel = Math.round((plan.monthlyPrice / channelCount) * 100) / 100;
		return {
			...plan,
			monthlyPrice: perChannel,
			footnote: plan.footnote
				? `${plan.footnote} · ~$${formatUsd(perChannel)}/channel at ${channelCount} channels`
				: `~$${formatUsd(perChannel)}/channel when you use ${channelCount} channels in one workspace`
		};
	});
}
