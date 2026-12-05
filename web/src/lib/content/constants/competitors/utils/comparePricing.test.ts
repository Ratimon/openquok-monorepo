import { describe, expect, it } from 'vitest';

import {
	bufferAnnualBillingMonthlyEquivalent,
	bufferMarginalMonthlyListTotal,
	expressFlatComparePlansPerChannel,
	formatAlternativesHubPriceRange,
	getOpenQuokSoloCompareChannelCount,
	resolveComparePricingDefaultChannelCount,
	scaleComparePlansToChannelTotal
} from '$lib/content/constants/competitors/utils/comparePricing';

describe('comparePricing', () => {
	it('uses OpenQuok Solo channel total as default for OpenQuok-led pairs', () => {
		const baseline = getOpenQuokSoloCompareChannelCount();
		expect(baseline).toBeGreaterThan(0);
		expect(
			resolveComparePricingDefaultChannelCount('openquok', 'buffer', 'flat', 'per_channel')
		).toBe(baseline);
	});

	it('scales Buffer Essentials with volume tiers and annual monthly equivalent at N channels', () => {
		const plans = [
			{
				name: 'Essentials',
				monthlyPrice: 6,
				tagline: 'Paid',
				footnote: 'From $6/channel / month'
			}
		];
		expect(bufferMarginalMonthlyListTotal(15, 'Essentials')).toBe(80);
		expect(bufferAnnualBillingMonthlyEquivalent(15, 'Essentials')).toBeCloseTo(66.67, 2);
		const scaled = scaleComparePlansToChannelTotal(plans, 'per_channel', 15, 'buffer');
		expect(scaled[0]?.monthlyPrice).toBeCloseTo(66.67, 2);
	});

	it('matches Buffer essentials annual display at 11 channels', () => {
		expect(bufferAnnualBillingMonthlyEquivalent(11, 'Essentials')).toBeCloseTo(53.33, 2);
		expect(bufferAnnualBillingMonthlyEquivalent(11, 'Team')).toBeCloseTo(103.33, 2);
	});

	it('scales Hopper HQ Grow per-account list price to channel total', () => {
		const plans = [{ name: 'Grow', monthlyPrice: 6, tagline: 'Per account' }];
		const scaled = scaleComparePlansToChannelTotal(plans, 'per_channel', 15);
		expect(scaled[0]?.monthlyPrice).toBe(90);
	});

	it('formats alternatives hub price ranges for monthly and one-time plans', () => {
		expect(
			formatAlternativesHubPriceRange([
				{ name: 'Free', monthlyPrice: 0, tagline: '' },
				{ name: 'Pro', monthlyPrice: 49, tagline: '' }
			])
		).toBe('$0–$49/mo');

		expect(
			formatAlternativesHubPriceRange([
				{ name: 'Basic', monthlyPrice: 149, pricePeriod: 'one_time', tagline: '' },
				{ name: 'Pro', monthlyPrice: 249, pricePeriod: 'one_time', tagline: '' }
			])
		).toBe('$149–$249 one-time');
	});
});
