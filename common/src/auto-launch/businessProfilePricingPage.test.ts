import { describe, expect, it } from 'vitest';

import {
	buildDefaultBusinessProfilePricingSummary,
	formatBusinessProfilePlanPriceLabel,
	normalizeBusinessProfilePricingPage,
} from './businessProfilePricingPage.js';

describe('normalizeBusinessProfilePricingPage', () => {
	it('normalizes plans and sorts by sort_order', () => {
		const page = normalizeBusinessProfilePricingPage({
			plans: [
				{ name: ' Pro ', price_amount: 29, price_period: 'month', sort_order: 2 },
				{ name: 'Free', price_amount: 0, price_period: 'free', sort_order: 0 },
			],
		});
		expect(page?.plans?.map((p) => p.name)).toEqual(['Free', 'Pro']);
	});
});

describe('formatBusinessProfilePlanPriceLabel', () => {
	it('formats monthly USD', () => {
		expect(
			formatBusinessProfilePlanPriceLabel({
				name: 'Pro',
				price_amount: 29,
				price_currency: 'USD',
				price_period: 'month',
			})
		).toBe('$29/mo');
	});
});

describe('buildDefaultBusinessProfilePricingSummary', () => {
	it('mentions freemium and lowest plan', () => {
		const text = buildDefaultBusinessProfilePricingSummary({
			productName: 'OpenQuok',
			pricingType: 'freemium',
			plans: [
				{ name: 'Starter', price_amount: 19, price_period: 'month', price_currency: 'USD' },
			],
			sourceUrl: 'https://openquok.com/pricing',
			verifiedAt: '2026-12-20',
		});
		expect(text).toContain('OpenQuok');
		expect(text).toContain('freemium');
		expect(text).toContain('$19/mo');
	});
});