import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';

import {
	createLaunchProductDetailProductSchema,
	createLaunchProductDetailSchema,
	createLaunchProductDetailWebPageSchema,
	createLaunchProductsCollectionPageSchema,
	createLaunchProductsItemListSchema,
	resolveLaunchProductSeoDescription
} from './createLaunchProductsSeoSchema';

function makeProductVm(
	overrides: Partial<LaunchShowcaseProductPageViewModel> = {}
): LaunchShowcaseProductPageViewModel {
	return {
		slug: 'demo-app',
		status: 'approved',
		launchSku: 'free',
		approvedAt: '2026-01-01T00:00:00.000Z',
		websiteFollow: true,
		isOwnerPreview: false,
		isSharePreview: false,
		entryId: 'entry-1',
		listingOrganizationId: 'org-1',
		viewerIsOwner: false,
		viewerIsFollowing: false,
		profile: {
			name: 'Demo App',
			tagline: 'Ship faster',
			description: '<p>Long <strong>HTML</strong> description.</p>',
			websiteUrl: 'https://example.com',
			logoUrl: 'https://cdn.example.com/logo.png',
			galleryUrls: [],
			pricingLabel: null,
			pricingType: null,
			pricingPage: { summary: null, sourceUrl: null, verifiedAt: null, plans: [] },
			tags: ['SaaS', 'Developer tools'],
			launchVideoUrl: null,
			categories: [],
			useCases: [],
			targetAudiences: [],
			platforms: [],
			techStack: [],
			alternatives: [],
			isOpenSource: false,
			repositoryUrl: null,
			socialLinks: [],
			acquisitionListed: false,
			askingPriceUsd: null,
			sellingReason: null
		},
		postGroups: [],
		...overrides
	};
}

describe('resolveLaunchProductSeoDescription', () => {
	it('prefers tagline over HTML description', () => {
		expect(resolveLaunchProductSeoDescription(makeProductVm().profile)).toBe('Ship faster');
	});

	it('strips HTML from description when tagline is empty', () => {
		const profile = makeProductVm().profile;
		profile.tagline = null;
		expect(resolveLaunchProductSeoDescription(profile)).toBe('Long HTML description.');
	});
});

describe('createLaunchProductDetailSchema', () => {
	const canonical = 'https://www.openquok.com/products/demo-app';

	it('emits Product, WebPage, and BreadcrumbList nodes', () => {
		const nodes = createLaunchProductDetailSchema({
			canonical,
			origin: 'https://www.openquok.com',
			companyName: 'OpenQuok',
			pageTitle: 'Demo App',
			pageDescription: 'Ship faster',
			productVm: makeProductVm()
		});

		expect(nodes).toHaveLength(3);
		expect(nodes[0]).toMatchObject({
			'@type': 'BreadcrumbList',
			itemListElement: expect.arrayContaining([
				expect.objectContaining({ name: 'Home', position: 1 }),
				expect.objectContaining({ name: 'Products', position: 2 }),
				expect.objectContaining({ name: 'Demo App', position: 3 })
			])
		});

		const webPage = createLaunchProductDetailWebPageSchema({
			canonical,
			origin: 'https://www.openquok.com',
			companyName: 'OpenQuok',
			name: 'Demo App',
			description: 'Ship faster'
		});
		expect(webPage).toMatchObject({
			'@type': 'WebPage',
			'@id': `${canonical}#webpage`,
			mainEntity: { '@id': `${canonical}#product` }
		});

		const product = createLaunchProductDetailProductSchema({
			canonical,
			productVm: makeProductVm()
		});
		expect(product).toMatchObject({
			'@type': 'Product',
			'@id': `${canonical}#product`,
			name: 'Demo App',
			description: 'Ship faster',
			url: canonical,
			image: 'https://cdn.example.com/logo.png',
			category: 'SaaS',
			sameAs: 'https://example.com'
		});
	});
});

describe('createLaunchProductsCollectionPageSchema', () => {
	it('links CollectionPage mainEntity to the hub item list', () => {
		const canonical = 'https://www.openquok.com/products';
		const page = createLaunchProductsCollectionPageSchema({
			canonical,
			origin: 'https://www.openquok.com',
			companyName: 'OpenQuok',
			name: 'All products',
			description: 'Every live chart listing.',
			mainEntityId: `${canonical}#products-list`
		});

		expect(page).toMatchObject({
			'@type': 'CollectionPage',
			mainEntity: { '@id': `${canonical}#products-list` }
		});
	});
});

describe('createLaunchProductsItemListSchema', () => {
	it('uses global positions from listOffset', () => {
		const list = createLaunchProductsItemListSchema({
			canonical: 'https://www.openquok.com/products',
			origin: 'https://www.openquok.com',
			name: 'All products',
			description: 'Catalog',
			products: [
				{
					slug: 'alpha',
					name: 'Alpha',
					tagline: null,
					logoUrl: null,
					tags: [],
					approvedAt: '2026-01-01T00:00:00.000Z',
					pricingLabel: null,
					pricingType: null,
					pricingPage: { summary: null, sourceUrl: null, verifiedAt: null, plans: [] }
				}
			],
			totalCount: 25,
			listOffset: 12
		});

		expect(list.numberOfItems).toBe(25);
		expect(list.itemListElement?.[0]).toMatchObject({ position: 13 });
	});
});