import type {
	BreadcrumbList,
	CollectionPage,
	DefinedTerm,
	DefinedTermSet,
	ItemList,
	Product,
	WebPage,
	WebSite
} from 'schema-dts';

import {
	getRootPathPublicProducts,
	getRootPathPublicProductsCategories,
	getRootPathPublicProductsCategory,
	getRootPathPublicProductsTag,
	getRootPathPublicProductsTags
} from '$lib/area-public/constants/getRootPathPublicProducts';
import { buildListingsHubBreadcrumbItems } from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import type {
	LaunchShowcaseProductCatalogItemViewModel,
	LaunchShowcaseProductPageViewModel
} from '$lib/launch-showcase/launch-showcase.types';
import { createBreadcrumbListSchema } from '$lib/seo/buildPublicLandingBreadcrumbJsonLd';
import type { JsonLdGraphNode } from '$lib/seo/jsonLdSchema';
import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';
import type {
	LaunchProductsCategoryOverviewItem,
	LaunchProductsTagOverviewItem
} from '$lib/launch-showcase/utils/hub/buildLaunchProductsOverviewCounts';

type DefinedTermInput = {
	slug: string;
	name: string;
	description?: string | null;
	url: string;
	inDefinedTermSet: string;
};

function toDefinedTerm(params: DefinedTermInput): DefinedTerm {
	const { slug, name, description, url, inDefinedTermSet } = params;

	return {
		'@type': 'DefinedTerm',
		'@id': `${url}#term`,
		name,
		description: description?.trim() || undefined,
		url,
		termCode: slug,
		inDefinedTermSet
	};
}

export function createLaunchProductsCollectionPageSchema(params: {
	canonical: string;
	origin: string;
	companyName: string;
	name: string;
	description: string;
	mainEntityId?: string;
	about?: DefinedTerm | DefinedTerm[];
}): CollectionPage {
	const { canonical, origin, companyName, name, description, mainEntityId, about } = params;

	return {
		'@type': 'CollectionPage',
		'@id': `${canonical}#webpage`,
		name,
		description,
		url: canonical,
		mainEntity: mainEntityId ? { '@id': mainEntityId } : undefined,
		about,
		isPartOf: {
			'@type': 'WebSite',
			name: companyName,
			url: origin
		} as WebSite
	};
}

export function createLaunchProductsItemListSchema(params: {
	canonical: string;
	origin: string;
	name: string;
	description: string;
	products: LaunchShowcaseProductCatalogItemViewModel[];
	totalCount?: number;
	listOffset?: number;
}): ItemList {
	const { canonical, origin, name, description, products, totalCount, listOffset = 0 } = params;

	return {
		'@type': 'ItemList',
		'@id': `${canonical}#products-list`,
		name,
		description,
		url: canonical,
		numberOfItems: totalCount ?? products.length,
		itemListOrder: 'https://schema.org/ItemListOrderDescending',
		itemListElement: products.map((product, index) => {
			const itemUrl = new URL(`${getRootPathPublicProducts()}/${product.slug}`, origin).href;
			return {
				'@type': 'ListItem',
				position: listOffset + index + 1,
				url: itemUrl,
				item: {
					'@type': 'Thing',
					name: product.name,
					description: product.tagline?.trim() || undefined,
					url: itemUrl
				}
			};
		})
	};
}

export function createLaunchProductsCategoryAboutSchema(params: {
	origin: string;
	slug: string;
	name: string;
	description?: string | null;
}): DefinedTerm {
	const url = new URL(getRootPathPublicProductsCategory(params.slug), params.origin).href;
	return toDefinedTerm({
		slug: params.slug,
		name: params.name,
		description: params.description,
		url,
		inDefinedTermSet: new URL(getRootPathPublicProductsCategories(), params.origin).href
	});
}

export function createLaunchProductsTagAboutSchema(params: {
	origin: string;
	slug: string;
	name: string;
	description?: string | null;
}): DefinedTerm {
	const url = new URL(getRootPathPublicProductsTag(params.slug), params.origin).href;
	return toDefinedTerm({
		slug: params.slug,
		name: params.name,
		description: params.description,
		url,
		inDefinedTermSet: new URL(getRootPathPublicProductsTags(), params.origin).href
	});
}

export function createLaunchProductsCategoryTermSetSchema(params: {
	canonical: string;
	origin: string;
	name: string;
	description: string;
	categories: LaunchProductsCategoryOverviewItem[];
}): DefinedTermSet {
	const { canonical, origin, name, description, categories } = params;
	const setUrl = new URL(getRootPathPublicProductsCategories(), origin).href;

	return {
		'@type': 'DefinedTermSet',
		'@id': `${canonical}#categories-set`,
		name,
		description,
		url: canonical,
		about: {
			'@type': 'Thing',
			name: 'Product chart categories',
			url: setUrl
		},
		hasDefinedTerm: categories.map((category) =>
			toDefinedTerm({
				slug: category.slug,
				name: category.name,
				description: category.description,
				url: new URL(getRootPathPublicProductsCategory(category.slug), origin).href,
				inDefinedTermSet: setUrl
			})
		)
	};
}

export function createLaunchProductsTagTermSetSchema(params: {
	canonical: string;
	origin: string;
	name: string;
	description: string;
	tags: LaunchProductsTagOverviewItem[];
}): DefinedTermSet {
	const { canonical, origin, name, description, tags } = params;
	const setUrl = new URL(getRootPathPublicProductsTags(), origin).href;

	return {
		'@type': 'DefinedTermSet',
		'@id': `${canonical}#tags-set`,
		name,
		description,
		url: canonical,
		about: {
			'@type': 'Thing',
			name: 'Product chart tags',
			url: setUrl
		},
		hasDefinedTerm: tags.map((tag) =>
			toDefinedTerm({
				slug: tag.slug,
				name: tag.label,
				description: `${tag.count} listings`,
				url: new URL(getRootPathPublicProductsTag(tag.slug), origin).href,
				inDefinedTermSet: setUrl
			})
		)
	};
}

export function resolveLaunchProductSeoDescription(
	profile: LaunchShowcaseProductPageViewModel['profile']
): string {
	const tagline = profile.tagline?.trim();
	if (tagline) {
		return tagline;
	}

	const richDescription = profile.description?.trim();
	if (richDescription) {
		const plain = stripHtmlToPlainText(richDescription).trim();
		if (plain) {
			return plain.slice(0, 160);
		}
	}

	return `Social chart listing for ${profile.name}.`;
}

function launchProductDetailProductId(canonical: string): string {
	return `${canonical}#product`;
}

export function createLaunchProductDetailProductSchema(params: {
	canonical: string;
	productVm: LaunchShowcaseProductPageViewModel;
}): Product {
	const { canonical, productVm } = params;
	const { profile } = productVm;
	const description = resolveLaunchProductSeoDescription(profile);
	const logoUrl = profile.logoUrl?.trim();
	const websiteUrl = profile.websiteUrl?.trim();
	const firstTag = profile.tags.map((tag) => tag.trim()).find((tag) => tag.length > 0);

	const product: Product = {
		'@type': 'Product',
		'@id': launchProductDetailProductId(canonical),
		name: profile.name.trim(),
		description,
		url: canonical,
		...(logoUrl ? { image: logoUrl } : {}),
		...(firstTag ? { category: firstTag } : {}),
		...(websiteUrl ? { sameAs: websiteUrl } : {})
	};

	return product;
}

export function createLaunchProductDetailWebPageSchema(params: {
	canonical: string;
	origin: string;
	companyName: string;
	name: string;
	description: string;
}): WebPage {
	const { canonical, origin, companyName, name, description } = params;

	return {
		'@type': 'WebPage',
		'@id': `${canonical}#webpage`,
		name,
		description,
		url: canonical,
		mainEntity: { '@id': launchProductDetailProductId(canonical) },
		isPartOf: {
			'@type': 'WebSite',
			name: companyName,
			url: origin
		} satisfies WebSite
	};
}

export function createLaunchProductDetailBreadcrumbSchema(params: {
	origin: string;
	productName: string;
}): BreadcrumbList {
	return createBreadcrumbListSchema(
		buildListingsHubBreadcrumbItems({
			kind: 'products',
			variant: 'site',
			siteLabel: params.productName
		}),
		params.origin
	);
}

/** Product detail JSON-LD nodes: BreadcrumbList, WebPage (`mainEntity` → product), Product. */
export function createLaunchProductDetailSchema(params: {
	canonical: string;
	origin: string;
	companyName: string;
	pageTitle: string;
	pageDescription: string;
	productVm: LaunchShowcaseProductPageViewModel;
}): JsonLdGraphNode[] {
	const { canonical, origin, companyName, pageTitle, pageDescription, productVm } = params;

	return [
		createLaunchProductDetailBreadcrumbSchema({
			origin,
			productName: productVm.profile.name
		}),
		createLaunchProductDetailWebPageSchema({
			canonical,
			origin,
			companyName,
			name: pageTitle,
			description: pageDescription
		}),
		createLaunchProductDetailProductSchema({ canonical, productVm })
	];
}