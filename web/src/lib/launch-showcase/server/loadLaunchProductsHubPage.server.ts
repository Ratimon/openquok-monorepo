import { error } from '@sveltejs/kit';
import type { MetaTagsProps } from 'svelte-meta-tags';
import type { ServerLoadEvent } from '@sveltejs/kit';
import type { DefinedTerm } from 'schema-dts';

import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import {
	buildListingsHubBreadcrumbItems,
	deriveListingsHubBreadcrumbVariant
} from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
import type { LaunchProductsHubFilters } from '$lib/launch-showcase/launch-showcase.types';
import { parseLaunchProductsHubQueryFiltersFromUrl } from '$lib/launch-showcase/utils/hub/parseLaunchProductsHubQueryFiltersFromUrl';
import { resolveLaunchProductsHubCatalog } from '$lib/launch-showcase/utils/hub/resolveLaunchProductsHubCatalog';
import { shouldNoindexLaunchProductsHubListing } from '$lib/launch-showcase/utils/hub/shouldNoindexLaunchProductsHubListing';
import { formatLaunchProductsHubHeroDescription } from '$lib/launch-showcase/utils/hub/buildLaunchProductsHubStats';
import {
	createLaunchProductsCategoryAboutSchema,
	createLaunchProductsCollectionPageSchema,
	createLaunchProductsItemListSchema,
	createLaunchProductsTagAboutSchema
} from '$lib/launch-showcase/utils/seo/createLaunchProductsSeoSchema';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createBreadcrumbListSchema } from '$lib/seo/buildPublicLandingBreadcrumbJsonLd';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';
import { parseHubListPagination } from '$lib/listings/utils/hubListPagination';

type LaunchProductsHubLoadOverrides = {
	fixedCategorySlug?: string;
	fixedTagSlug?: string;
	heroTitle?: string;
	heroDescription?: string;
	customSlug?: string;
	categoryTermName?: string;
	categoryTermDescription?: string;
	tagTermName?: string;
	tagTermDescription?: string;
};

export async function loadLaunchProductsHubPage(
	event: ServerLoadEvent,
	overrides: LaunchProductsHubLoadOverrides = {}
) {
	const { url, fetch, cookies, parent } = event;
	const {
		fixedCategorySlug,
		fixedTagSlug,
		heroTitle,
		heroDescription,
		customSlug,
		categoryTermName,
		categoryTermDescription,
		tagTermName,
		tagTermDescription
	} = overrides;

	const accessToken = cookies.get('access_token');
	const isLoggedIn = !!accessToken;

	const { companyInformationPm, marketingInformationPm } = await parent();
	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

	const queryFilters = parseLaunchProductsHubQueryFiltersFromUrl(url.searchParams);
	const filters: LaunchProductsHubFilters = {
		sort: queryFilters.sort,
		...(queryFilters.search ? { search: queryFilters.search } : {})
	};

	if (fixedCategorySlug) {
		filters.category = fixedCategorySlug;
	}
	if (fixedTagSlug) {
		filters.tags = [fixedTagSlug];
	}

	const pagination = parseHubListPagination(url.searchParams);
	const isMainHub = !fixedCategorySlug && !fixedTagSlug;

	const catalog = await resolveLaunchProductsHubCatalog({
		filters,
		pagination,
		fetch,
		loadHubStats: isMainHub
	});

	if (catalog.categoryNotFound) {
		throw error(404, 'Category not found');
	}
	if (catalog.tagNotFound) {
		throw error(404, 'Tag not found');
	}

	const {
		productsVm,
		tagsVm,
		categoriesVm,
		totalApprovedCount,
		filtersVm,
		filteredCount,
		page,
		itemsPerPage,
		totalPages,
		listOffset,
		statsVm
	} = catalog;

	const customTitle = heroTitle ?? PUBLIC_LAUNCH_PRODUCTS_HUB.title;
	const customDescription =
		heroDescription ??
		(statsVm ? formatLaunchProductsHubHeroDescription(statsVm) : PUBLIC_LAUNCH_PRODUCTS_HUB.description);

	const seoKeywords = PUBLIC_LAUNCH_PRODUCTS_HUB.seoKeywords.filter(
		(keyword) => typeof keyword === 'string' && keyword.trim().length > 0
	);

	const metaTags = (await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customSlug: customSlug ?? getRootPathPublicProducts(),
		customTags: seoKeywords,
		requestUrl: url
	})) satisfies MetaTagsProps;

	const canonical = buildCanonicalUrl(url);
	const noindexHubListing = shouldNoindexLaunchProductsHubListing(url);

	const pageMetaTags = Object.freeze({
		...withCanonicalMetaTags(metaTags, canonical, {
			openGraph: {
				title: customTitle,
				description: customDescription
			},
			twitter: {
				title: customTitle,
				description: customDescription
			}
		}),
		...(noindexHubListing ? { robots: 'noindex, follow' } : {})
	}) satisfies MetaTagsProps;

	const aboutNodes = [
		fixedCategorySlug
			? createLaunchProductsCategoryAboutSchema({
					origin: url.origin,
					slug: fixedCategorySlug,
					name: categoryTermName ?? customTitle,
					description: categoryTermDescription ?? customDescription
				})
			: null,
		fixedTagSlug
			? createLaunchProductsTagAboutSchema({
					origin: url.origin,
					slug: fixedTagSlug,
					name: tagTermName ?? customTitle,
					description: tagTermDescription ?? customDescription
				})
			: null
	].filter((node): node is DefinedTerm => node !== null);

	const listingsBreadcrumbVariant = deriveListingsHubBreadcrumbVariant({
		fixedCategorySlug,
		fixedTagSlug
	});
	const listingsBreadcrumb = {
		kind: 'products' as const,
		variant: listingsBreadcrumbVariant,
		categoryLabel: fixedCategorySlug ? (categoryTermName ?? null) : null,
		categorySlug: fixedCategorySlug ?? null,
		tagLabel: fixedTagSlug ? (tagTermName ?? null) : null
	};

	const schemaData = createJsonLdGraph(
		filterNonEmptyJsonLdNodes([
			createBreadcrumbListSchema(
				buildListingsHubBreadcrumbItems(listingsBreadcrumb),
				url.origin
			),
			createLaunchProductsCollectionPageSchema({
				canonical,
				origin: url.origin,
				companyName,
				name: customTitle,
				description: customDescription,
				mainEntityId: noindexHubListing ? undefined : `${canonical}#products-list`,
				about: aboutNodes.length > 0 ? aboutNodes : undefined
			}),
			...(noindexHubListing
				? []
				: [
						createLaunchProductsItemListSchema({
							canonical,
							origin: url.origin,
							name: customTitle,
							description: customDescription,
							products: productsVm,
							totalCount: filteredCount,
							listOffset
						})
					]),
			...aboutNodes
		])
	);

	return {
		pageMetaTags,
		isLoggedIn,
		productsVm,
		tagsVm,
		categoriesVm,
		totalApprovedCount,
		filtersVm,
		filteredCount,
		page,
		itemsPerPage,
		totalPages,
		listOffset,
		schemaData,
		heroTitle: customTitle,
		heroDescription: customDescription,
		heroSubtitle: PUBLIC_LAUNCH_PRODUCTS_HUB.subtitle,
		statsVm,
		listingsBreadcrumb
	};
}