import { describe, expect, it } from 'vitest';

import { getCompareProduct } from '$lib/content/constants/competitors';
import { buildCompetitorIndustryFaqItems } from '$lib/content/constants/faq/buildCompetitorIndustryFaqItems';

describe('buildCompetitorIndustryFaqItems', () => {
	it('returns no rows for OpenQuok', () => {
		const product = getCompareProduct('openquok')!;
		expect(buildCompetitorIndustryFaqItems(product, 'alternatives')).toEqual([]);
	});

	it('hootsuite emits worth-it and expensive for per-seat pricing', () => {
		const product = getCompareProduct('hootsuite')!;
		const titles = buildCompetitorIndustryFaqItems(product, 'alternatives').map((item) => item.title);

		expect(titles).toContain('Is Hootsuite worth it?');
		expect(titles).toContain('Why is Hootsuite so expensive?');
	});

	it('buffer per-channel pricing skips expensive row at default thresholds', () => {
		const product = getCompareProduct('buffer')!;
		const titles = buildCompetitorIndustryFaqItems(product, 'alternatives').map((item) => item.title);

		expect(titles).toContain('Is Buffer worth it?');
		expect(titles).not.toContain('Why is Buffer so expensive?');
	});

	it('cancel answers name the product and point to the vendor site', () => {
		const product = getCompareProduct('hootsuite')!;
		const cancel = buildCompetitorIndustryFaqItems(product, 'compare').find((item) =>
			item.title.startsWith('How do I cancel')
		);

		expect(cancel?.title).toBe('How do I cancel Hootsuite?');
		expect(cancel?.description).toMatch(/hootsuite\.com/i);
		expect(cancel?.description).not.toMatch(/scam|terrible/i);
	});

	it('caps at four unique industry rows', () => {
		const product = getCompareProduct('boringlaunch')!;
		const items = buildCompetitorIndustryFaqItems(product, 'alternatives');

		expect(items.length).toBeLessThanOrEqual(4);
		expect(new Set(items.map((item) => item.title)).size).toBe(items.length);
	});

	it('appends OpenQuok compare and alternatives links in alternatives context', () => {
		const product = getCompareProduct('buffer')!;
		const worthIt = buildCompetitorIndustryFaqItems(product, 'alternatives').find((item) =>
			item.title.includes('worth it')
		);

		expect(worthIt?.description).toContain('OpenQuok vs Buffer');
		expect(worthIt?.description).toContain('Buffer alternatives');
	});
});