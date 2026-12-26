import { describe, expect, it } from 'vitest';

import {
	flattenPublicPricingFaqSections,
	getPublicPricingFaqSections
} from '$lib/content/constants/faq/pricing/pricingFaq';

describe('getPublicPricingFaqSections', () => {
	it('returns three abbreviated sections on the pricing hub', () => {
		const sections = getPublicPricingFaqSections('all');
		expect(sections).toHaveLength(3);
		expect(sections.map((s) => s.anchorId)).toEqual([
			'pricing-faq-launchpad',
			'pricing-faq-social-scheduler',
			'pricing-faq-directory'
		]);
	});

	it('returns one full section per product pricing route', () => {
		expect(getPublicPricingFaqSections('launchpad')).toHaveLength(1);
		expect(getPublicPricingFaqSections('social-scheduler')).toHaveLength(1);
		expect(getPublicPricingFaqSections('directory')).toHaveLength(1);
	});

	it('uses distinct section titles on the hub', () => {
		const titles = getPublicPricingFaqSections('all').map((s) => s.faqTitle);
		expect(new Set(titles).size).toBe(titles.length);
	});
});

describe('flattenPublicPricingFaqSections', () => {
	it('deduplicates FAQ items by id or title across sections', () => {
		const flattened = flattenPublicPricingFaqSections(getPublicPricingFaqSections('social-scheduler'));
		const keys = flattened.map((item) => item.id ?? item.title);
		expect(new Set(keys).size).toBe(keys.length);
	});
});