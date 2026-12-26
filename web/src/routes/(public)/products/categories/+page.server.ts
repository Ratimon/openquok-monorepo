import type { MetaTagsProps } from 'svelte-meta-tags';

import { getRootPathPublicProductsCategories } from '$lib/area-public/constants/getRootPathPublicProducts';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { buildListingsHubBreadcrumbItems } from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import { LAUNCH_PRODUCTS_HUB_CATEGORIES } from '$lib/launch-showcase/constants/launchProductsHubCategories';
import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { buildLaunchProductsCategoryOverview } from '$lib/launch-showcase/utils/hub/buildLaunchProductsOverviewCounts';
import {
	createLaunchProductsCategoryTermSetSchema,
	createLaunchProductsCollectionPageSchema
} from '$lib/launch-showcase/utils/seo/createLaunchProductsSeoSchema';
import { HUB_LIST_FETCH_LIMIT } from '$lib/listings/utils/hubListPagination';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createBreadcrumbListSchema } from '$lib/seo/buildPublicLandingBreadcrumbJsonLd';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';

export const ssr = true;

export async function load({ url, fetch, cookies, parent }) {
	const accessToken = cookies.get('access_token');
	const isLoggedIn = !!accessToken;

	const { companyInformationPm, marketingInformationPm } = await parent();
	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

	const customTitle = 'Product chart categories';
	const customDescription =
		'Browse approved product listings by curated category — SaaS, developer tools, AI, marketing, and productivity.';
	const customSlug = getRootPathPublicProductsCategories();

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customTags: [...PUBLIC_LAUNCH_PRODUCTS_HUB.seoKeywords],
		customSlug,
		requestUrl: url
	}) satisfies MetaTagsProps;

	const canonical = buildCanonicalUrl(url);
	const pageMetaTags = withCanonicalMetaTags(metaTags, canonical, {
		openGraph: {
			title: customTitle,
			description: customDescription
		},
		twitter: {
			title: customTitle,
			description: customDescription
		}
	});

	const catalog = await launchShowcaseRepository.listPublicProducts({
		fetch,
		sort: 'newest',
		limit: HUB_LIST_FETCH_LIMIT,
		offset: 0
	});

	const categories = buildLaunchProductsCategoryOverview(
		LAUNCH_PRODUCTS_HUB_CATEGORIES,
		catalog.items
	);

	const listingsBreadcrumb = {
		kind: 'products' as const,
		variant: 'categories-index' as const,
		categoryLabel: null,
		categorySlug: null,
		tagLabel: null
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
				mainEntityId: `${canonical}#categories-set`
			}),
			createLaunchProductsCategoryTermSetSchema({
				canonical,
				origin: url.origin,
				name: 'Product chart categories',
				description: customDescription,
				categories
			})
		])
	);

	return {
		pageMetaTags,
		isLoggedIn,
		categories,
		schemaData,
		listingsBreadcrumb
	};
}