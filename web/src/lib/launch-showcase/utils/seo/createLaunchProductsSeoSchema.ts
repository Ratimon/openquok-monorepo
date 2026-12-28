import type {
	AggregateRating,
	BreadcrumbList,
	CollectionPage,
	DefinedTerm,
	DefinedTermSet,
	ItemList,
	Offer,
	Organization,
	Product,
	Review,
	SoftwareApplication,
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

	return `Launchpad product listing for ${profile.name}.`;
}

export type LaunchProductDetailReviewsInput = {
	summary: {
		reviewCount: number;
		averageRating: number | null;
	};
	reviews: Array<{
		id: string;
		rating: number;
		body: string | null;
		createdAt: string;
		author: {
			fullName: string | null;
			username: string | null;
		};
	}>;
};

const LAUNCH_PRODUCT_REVIEW_JSON_LD_CAP = 5;
const LAUNCH_PRODUCT_OFFER_JSON_LD_CAP = 6;

function launchProductDetailProductId(canonical: string): string {
	return `${canonical}#product`;
}

function launchProductListedOrganizationId(canonical: string): string {
	return `${canonical}#listed-organization`;
}

function collectLaunchProductSameAsUrls(productVm: LaunchShowcaseProductPageViewModel): string[] {
	const urls = new Set<string>();
	const push = (raw: string | null | undefined) => {
		const trimmed = raw?.trim();
		if (trimmed && /^https?:\/\//i.test(trimmed)) {
			urls.add(trimmed);
		}
	};

	push(productVm.profile.websiteUrl);
	push(productVm.profile.repositoryUrl);
	for (const link of productVm.profile.socialLinks) {
		push(link.url);
	}
	for (const channel of productVm.connectedChannels ?? []) {
		push(channel.profileUrl);
	}

	return [...urls];
}

function launchProductSoftwareApplicationCategory(
	profile: LaunchShowcaseProductPageViewModel['profile']
): string {
	const category = profile.categories.map((entry) => entry.trim()).find((entry) => entry.length > 0);
	if (category) return category;
	const tag = profile.tags.map((entry) => entry.trim()).find((entry) => entry.length > 0);
	return tag ?? 'BusinessApplication';
}

function productEmitsSoftwareApplicationTypes(
	profile: LaunchShowcaseProductPageViewModel['profile']
): boolean {
	if (profile.platforms.length > 0) return true;
	if (profile.techStack.length > 0) return true;
	const pricingType = profile.pricingType;
	if (pricingType === 'free' || pricingType === 'freemium' || pricingType === 'paid') {
		return true;
	}
	const haystack = [...profile.tags, ...profile.categories].join(' ').toLowerCase();
	return /saas|software|api|developer|app|platform|tool/.test(haystack);
}

function createLaunchProductPricingOffers(
	canonical: string,
	profile: LaunchShowcaseProductPageViewModel['profile']
): Offer[] {
	const plans = profile.pricingPage?.plans ?? [];
	const offers: Offer[] = [];

	for (const plan of plans.slice(0, LAUNCH_PRODUCT_OFFER_JSON_LD_CAP)) {
		const name = plan.name?.trim();
		if (!name) continue;
		const currency = plan.priceCurrency?.trim().toUpperCase();
		const hasNumericPrice = plan.priceAmount != null && Number.isFinite(plan.priceAmount);
		if (!hasNumericPrice && !plan.priceDisplay?.trim()) continue;

		offers.push({
			'@type': 'Offer',
			name,
			url: `${canonical}#product-pricing`,
			availability: 'https://schema.org/InStock',
			...(hasNumericPrice && currency
				? { price: plan.priceAmount, priceCurrency: currency }
				: {}),
			...(plan.priceDisplay?.trim() ? { description: plan.priceDisplay.trim() } : {})
		} satisfies Offer);
	}

	return offers;
}

export function createLaunchProductListedOrganizationSchema(params: {
	canonical: string;
	productVm: LaunchShowcaseProductPageViewModel;
}): Organization {
	const { canonical, productVm } = params;
	const { profile } = productVm;
	const logoUrl = profile.logoUrl?.trim();
	const websiteUrl = profile.websiteUrl?.trim();

	return {
		'@type': 'Organization',
		'@id': launchProductListedOrganizationId(canonical),
		name: profile.name.trim(),
		url: websiteUrl || canonical,
		...(logoUrl ? { logo: logoUrl } : {})
	} satisfies Organization;
}

function launchProductReviewAuthorName(author: {
	fullName: string | null;
	username: string | null;
}): string {
	return author.fullName?.trim() || author.username?.trim() || 'Community reviewer';
}

export function createLaunchProductDetailReviewNodes(
	canonical: string,
	reviewsInput: LaunchProductDetailReviewsInput
): Review[] {
	return reviewsInput.reviews
		.filter((row) => row.rating >= 1 && row.rating <= 5)
		.slice(0, LAUNCH_PRODUCT_REVIEW_JSON_LD_CAP)
		.map((row) => {
			const review: Review = {
				'@type': 'Review',
				'@id': `${canonical}#review-${row.id}`,
				author: {
					'@type': 'Person',
					name: launchProductReviewAuthorName(row.author)
				},
				reviewRating: {
					'@type': 'Rating',
					ratingValue: row.rating,
					bestRating: 5,
					worstRating: 1
				},
				datePublished: row.createdAt,
				...(row.body?.trim() ? { reviewBody: row.body.trim() } : {})
			};
			return review;
		});
}

export function createLaunchProductDetailProductSchema(params: {
	canonical: string;
	productVm: LaunchShowcaseProductPageViewModel;
	reviewsInput?: LaunchProductDetailReviewsInput | null;
}): Product & Partial<SoftwareApplication> {
	const { canonical, productVm, reviewsInput } = params;
	const { profile } = productVm;
	const description = resolveLaunchProductSeoDescription(profile);
	const logoUrl = profile.logoUrl?.trim();
	const firstTag = profile.tags.map((tag) => tag.trim()).find((tag) => tag.length > 0);
	const sameAs = collectLaunchProductSameAsUrls(productVm);
	const offers = createLaunchProductPricingOffers(canonical, profile);
	const softwareTypes = productEmitsSoftwareApplicationTypes(profile);

	const productTypes: Array<'Product' | 'SoftwareApplication'> = softwareTypes
		? ['Product', 'SoftwareApplication']
		: ['Product'];

	const product: Product & Partial<SoftwareApplication> = {
		'@type': productTypes.length === 1 ? productTypes[0] : productTypes,
		'@id': launchProductDetailProductId(canonical),
		name: profile.name.trim(),
		description,
		url: canonical,
		brand: { '@id': launchProductListedOrganizationId(canonical) },
		...(logoUrl ? { image: logoUrl } : {}),
		...(firstTag ? { category: firstTag } : {}),
		...(sameAs.length > 0 ? { sameAs } : {}),
		...(offers.length > 0 ? { offers } : {}),
		...(productVm.approvedAt
			? { datePublished: new Date(productVm.approvedAt).toISOString() }
			: {}),
		...(softwareTypes
			? {
					applicationCategory: launchProductSoftwareApplicationCategory(profile),
					operatingSystem: 'Web browser'
				}
			: {})
	};

	if (reviewsInput && reviewsInput.summary.reviewCount > 0) {
		const avg = reviewsInput.summary.averageRating;
		if (avg != null && Number.isFinite(avg)) {
			const reviewNodes = createLaunchProductDetailReviewNodes(canonical, reviewsInput);
			const aggregateRating: AggregateRating = {
				'@type': 'AggregateRating',
				ratingValue: Math.round(avg * 10) / 10,
				reviewCount: reviewsInput.summary.reviewCount,
				bestRating: 5,
				worstRating: 1
			};
			product.aggregateRating = aggregateRating;
			if (reviewNodes.length > 0) {
				product.review = reviewNodes.map((node) => ({ '@id': String(node['@id']) }));
			}
		}
	}

	return product;
}

export function createLaunchProductDetailWebPageSchema(params: {
	canonical: string;
	origin: string;
	companyName: string;
	name: string;
	description: string;
	hasFaqSection?: boolean;
	hasReviewsSection?: boolean;
}): WebPage {
	const { canonical, origin, companyName, name, description, hasFaqSection, hasReviewsSection } =
		params;

	const hasPart: Array<{ '@id': string }> = [];
	if (hasFaqSection) {
		hasPart.push({ '@id': `${canonical}#product-faq` });
	}
	if (hasReviewsSection) {
		hasPart.push({ '@id': `${canonical}#product-reviews` });
	}

	return {
		'@type': 'WebPage',
		'@id': `${canonical}#webpage`,
		name,
		description,
		url: canonical,
		mainEntity: { '@id': launchProductDetailProductId(canonical) },
		...(hasPart.length > 0 ? { hasPart } : {}),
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

/** Product detail JSON-LD nodes for `/products/{slug}` (graph emitted on approved public listings). */
export function createLaunchProductDetailSchema(params: {
	canonical: string;
	origin: string;
	companyName: string;
	pageTitle: string;
	pageDescription: string;
	productVm: LaunchShowcaseProductPageViewModel;
	reviewsInput?: LaunchProductDetailReviewsInput | null;
	hasFaqSection?: boolean;
}): JsonLdGraphNode[] {
	const {
		canonical,
		origin,
		companyName,
		pageTitle,
		pageDescription,
		productVm,
		reviewsInput,
		hasFaqSection
	} = params;

	const hasReviewsSection = Boolean(
		reviewsInput && reviewsInput.summary.reviewCount > 0
	);

	const reviewNodes =
		reviewsInput && hasReviewsSection
			? createLaunchProductDetailReviewNodes(canonical, reviewsInput)
			: [];

	return [
		createLaunchProductDetailBreadcrumbSchema({
			origin,
			productName: productVm.profile.name
		}),
		createLaunchProductListedOrganizationSchema({ canonical, productVm }),
		createLaunchProductDetailWebPageSchema({
			canonical,
			origin,
			companyName,
			name: pageTitle,
			description: pageDescription,
			hasFaqSection,
			hasReviewsSection
		}),
		createLaunchProductDetailProductSchema({ canonical, productVm, reviewsInput }),
		...reviewNodes
	];
}