import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseProductPublicProfileViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import {
	assertFaqJsonLdPlainTextAnswers,
	assertNoNofollowOnFirstPartyFaqLinks
} from '$lib/content/utils/publicFaqFunnel.test-utils';
import { route } from '$lib/utils/path';
import { getRootPathPublicProductsTag } from '$lib/area-public/constants/getRootPathPublicProducts';

import {
	buildLaunchProductBasicFaq,
	buildLaunchProductFaqIntroDescription,
	launchProductFaqItemsToPublicFaqItems,
	resolveLaunchProductHubCategory,
	resolveLaunchProductPageFaqItems
} from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';

const BASE_PROFILE: LaunchShowcaseProductPublicProfileViewModel = {
	name: 'Chart Demo',
	tagline: 'A product listing example',
	description: '<p>Demo <strong>description</strong> for readers.</p>',
	websiteUrl: 'https://example.com',
	logoUrl: null,
	galleryUrls: [],
	pricingLabel: null,
	pricingType: 'freemium',
	pricingPage: {
		summary: null,
		sourceUrl: null,
		verifiedAt: null,
		plans: [
			{
				name: 'Starter',
				priceAmount: 19,
				priceCurrency: 'USD',
				pricePeriod: 'month',
				priceDisplay: null,
				description: null,
				features: [],
				highlighted: false,
				sortOrder: 1
			}
		]
	},
	tags: ['SaaS', 'Developer Tools'],
	launchVideoUrl: null,
	categories: ['Software'],
	useCases: [],
	targetAudiences: [],
	platforms: [],
	techStack: [],
	alternatives: ['Acme Launch'],
	isOpenSource: false,
	repositoryUrl: null,
	socialLinks: [],
	acquisitionListed: false,
	askingPriceUsd: null,
	sellingReason: null,
	productPageFaq: []
};

function makeInput(
	overrides: Partial<Parameters<typeof buildLaunchProductBasicFaq>[0]> = {}
): Parameters<typeof buildLaunchProductBasicFaq>[0] {
	return {
		productName: 'Chart Demo',
		slug: 'chart-demo',
		approvedAt: '2026-06-01T12:00:00.000Z',
		websiteFollow: false,
		profile: BASE_PROFILE,
		...overrides
	};
}

describe('buildLaunchProductBasicFaq', () => {
	it('keeps FAQ intro short and reader-facing', () => {
		const intro = buildLaunchProductFaqIntroDescription({
			productName: 'OpenQuok',
			profile: BASE_PROFILE
		});
		expect(intro).toContain('OpenQuok — A product listing example.');
		expect(intro).toContain('Expand a question');
		expect(intro).not.toMatch(/public chart page|profile lists|grouped with/i);
	});

	it('returns six default questions', () => {
		const items = buildLaunchProductBasicFaq(makeInput());
		expect(items).toHaveLength(6);
		expect(items.map((item) => item.question)).toEqual([
			'What is Chart Demo?',
			'Is Chart Demo legit?',
			'Is Chart Demo free?',
			'How much does Chart Demo cost?',
			'What are alternatives to Chart Demo?',
			'What category does Chart Demo belong to?'
		]);
	});

	it('describes freemium free tier vs paid-only products', () => {
		const freemium = buildLaunchProductBasicFaq(makeInput()).find((item) =>
			/^Is .* free\?/.test(item.question)
		);
		expect(freemium?.answer).toMatch(/freemium/i);

		const paidFree = buildLaunchProductBasicFaq(
			makeInput({
				profile: {
					...BASE_PROFILE,
					pricingType: 'paid',
					pricingPage: { ...BASE_PROFILE.pricingPage, plans: [] }
				}
			})
		).find((item) => /^Is .* free\?/.test(item.question));
		expect(paidFree?.answer).toMatch(/paid product/i);

		const freeProduct = buildLaunchProductBasicFaq(
			makeInput({
				profile: {
					...BASE_PROFILE,
					pricingType: 'free',
					pricingPage: { ...BASE_PROFILE.pricingPage, plans: [] }
				}
			})
		).find((item) => /^Is .* free\?/.test(item.question));
		expect(freeProduct?.answer).toMatch(/^Yes\./);
	});

	it('links tags using slugified chart tag paths', () => {
		const category = resolveLaunchProductHubCategory(BASE_PROFILE);
		expect(category?.slug).toBe('saas');

		const tagHref = route(getRootPathPublicProductsTag('developer-tools'));
		const categoryAnswer = buildLaunchProductBasicFaq(makeInput()).find((item) =>
			/What category/.test(item.question)
		);
		expect(categoryAnswer?.answer).toContain(`href="${route('/products/categories/saas')}"`);
		expect(
			buildLaunchProductBasicFaq(
				makeInput({
					profile: {
						...BASE_PROFILE,
						tags: ['Edge Case Tag'],
						categories: []
					}
				})
			)
				.find((item) => /What category/.test(item.question))
				?.answer
		).toContain(`href="${route(getRootPathPublicProductsTag('edge-case-tag'))}"`);
		expect(tagHref).toBe('/products/tags/developer-tools');
	});

	it('mentions reviews only when summary has rows', () => {
		const withoutReviews = buildLaunchProductBasicFaq(makeInput()).find((item) =>
			/legit/i.test(item.question)
		);
		expect(withoutReviews?.answer).not.toMatch(/community reviews/i);

		const withReviews = buildLaunchProductBasicFaq(
			makeInput({ reviewsSummary: { reviewCount: 3, averageRating: 4.2 } })
		).find((item) => /legit/i.test(item.question));
		expect(withReviews?.answer).toMatch(/3 community reviews/i);
		expect(withReviews?.answer).toMatch(/4\.2 out of 5/i);
	});

	it('keeps FAQPage JSON-LD aligned with accordion plain text', () => {
		const items = launchProductFaqItemsToPublicFaqItems(
			buildLaunchProductBasicFaq(
				makeInput({ reviewsSummary: { reviewCount: 1, averageRating: 5 } })
			)
		);

		assertFaqJsonLdPlainTextAnswers({
			pageUrl: 'https://www.openquok.com/products/chart-demo#product-faq',
			items
		});
		assertNoNofollowOnFirstPartyFaqLinks(items);
	});
});

describe('resolveLaunchProductPageFaqItems', () => {
	it('prefers saved owner FAQ rows when present', () => {
		const saved = [{ question: 'Custom?', answer: '<p>Owner copy</p>' }];
		const resolved = resolveLaunchProductPageFaqItems({
			...makeInput(),
			savedFaqs: saved
		});
		expect(resolved).toEqual([{ question: 'Custom?', answer: '<p>Owner copy</p>' }]);
	});

	it('falls back to generated basics when saved rows are empty', () => {
		const resolved = resolveLaunchProductPageFaqItems({
			...makeInput(),
			savedFaqs: [{ question: '   ', answer: 'ignored' }]
		});
		expect(resolved).toHaveLength(6);
		expect(resolved[0]?.question).toBe('What is Chart Demo?');
	});
});