import { describe, expect, it } from 'vitest';

import { createPublicFaqSEOSchema } from '$lib/content/utils/createPublicFaqSEOSchema';
import {
	assertFaqJsonLdPlainTextAnswers,
	assertNoNofollowOnFirstPartyFaqLinks
} from '$lib/content/utils/publicFaqFunnel.test-utils';
import {
	buildSocialChartCommunityFaqVm,
	SOCIAL_CHART_COMMUNITY_FAQ_ITEMS
} from '$lib/launch-showcase/constants/socialChartCommunityFaq';

const CHARTS_COMMUNITY_FAQ_PAGE_URL = 'https://www.openquok.com/charts#community-notes-faq';

describe('social chart community FAQ (/charts)', () => {
	it('ships at least five gate and community topics', () => {
		expect(SOCIAL_CHART_COMMUNITY_FAQ_ITEMS.length).toBeGreaterThanOrEqual(5);
		const titles = SOCIAL_CHART_COMMUNITY_FAQ_ITEMS.map((item) => item.title);
		expect(titles.some((title) => /follow/i.test(title))).toBe(true);
		expect(titles.some((title) => /preset|own question/i.test(title))).toBe(true);
	});

	it('keeps FAQPage JSON-LD aligned with visible accordion copy', () => {
		const faq = buildSocialChartCommunityFaqVm();

		assertFaqJsonLdPlainTextAnswers({
			pageUrl: CHARTS_COMMUNITY_FAQ_PAGE_URL,
			items: faq.faqItems
		});

		const schema = createPublicFaqSEOSchema({
			pageUrl: CHARTS_COMMUNITY_FAQ_PAGE_URL,
			name: faq.faqTitle,
			description: faq.faqDescription,
			items: faq.faqItems
		});

		expect(schema['@type']).toBe('FAQPage');
		expect(schema.url).toBe('https://www.openquok.com/charts');
		const mainEntity = (schema as { mainEntity?: { name: string }[] }).mainEntity ?? [];
		expect(mainEntity).toHaveLength(faq.faqItems.length);
		for (let index = 0; index < faq.faqItems.length; index += 1) {
			expect(mainEntity[index]?.name).toBe(faq.faqItems[index]?.title);
		}

		assertNoNofollowOnFirstPartyFaqLinks(faq.faqItems);
	});

	it('documents submit-gate note requirement in FAQ answers', () => {
		const gateAnswer = SOCIAL_CHART_COMMUNITY_FAQ_ITEMS[0]?.description ?? '';
		const followAnswer =
			SOCIAL_CHART_COMMUNITY_FAQ_ITEMS.find((item) => /follow businesses/i.test(item.title))
				?.description ?? '';

		expect(gateAnswer).toMatch(/community note/i);
		expect(gateAnswer).toMatch(/20 characters/i);
		expect(gateAnswer).toMatch(/each time you submit/i);
		expect(gateAnswer).toMatch(/last submission for review/i);
		expect(gateAnswer).toMatch(/showcased post/i);
		expect(gateAnswer).not.toMatch(/follow one business/i);
		expect(followAnswer).toMatch(/optional/i);
		expect(followAnswer).toMatch(/not required/i);
		expect(followAnswer).not.toMatch(/first submission for review/i);
	});
});