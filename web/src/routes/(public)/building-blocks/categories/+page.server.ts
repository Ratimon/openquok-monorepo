import type { MetaTagsProps } from 'svelte-meta-tags';

import {
	getRootPathPublicBuildingBlocksCategories
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { loadCatalogHubNavCountsPeerPlaybooks } from '$lib/area-public/server/loadCatalogHubNavCounts.server';
import { publicBuildingBlocksPagePresenter } from '$lib/area-public/index';
import {
	CONFIG_SCHEMA_COMPANY,
	CONFIG_SCHEMA_MARKETING
} from '$lib/config/constants/config';
import { extensionsHubPresenter, extensionsHubRepository } from '$lib/extensions-hub/index';
import {
	createCategoryTermSetSchema,
	createCollectionPageSchema
} from '$lib/extensions-hub/utils/createBuildingBlocksSeoSchema';
import { PUBLIC_BUILDING_BLOCKS_HUB } from '$lib/extensions-hub/constants/publicExtensionsHubCopy';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { buildListingsHubBreadcrumbItems } from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import { createBreadcrumbListSchema } from '$lib/seo/buildPublicLandingBreadcrumbJsonLd';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';

export const ssr = true;

export async function load({ url, fetch, cookies, parent }) {
	const accessToken = cookies.get('access_token');
	const isLoggedIn = !!accessToken;

	const { companyInformationPm, marketingInformationPm } = await parent();
	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

	const customTitle = 'Social Scheduling Building Block Categories';
	const customDescription =
		'Browse building block categories for social media scheduling — skills and MCP servers grouped by platform, topic, and marketing use case.';
	const customSlug = getRootPathPublicBuildingBlocksCategories();

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customTags: [...PUBLIC_BUILDING_BLOCKS_HUB.seoKeywords],
		customSlug,
		requestUrl: url
	}) satisfies MetaTagsProps;

	const canonical = buildCanonicalUrl(url);
	const pageMetaTags = withCanonicalMetaTags(metaTags, canonical, {
		openGraph: {
			title: String(CONFIG_SCHEMA_MARKETING.META_TITLE.default),
			description: String(CONFIG_SCHEMA_MARKETING.META_DESCRIPTION.default)
		}
	});

	const hub = await publicBuildingBlocksPagePresenter.loadBuildingBlocksHubStateless({ fetch, limit: 50 });
	const catalogHubNavCounts = await loadCatalogHubNavCountsPeerPlaybooks(fetch, hub.extensions.length);
	const categoryDetails = await extensionsHubRepository.getActiveCategories(fetch);
	const categories = extensionsHubPresenter.buildExtensionCategoriesOverviewVm(
		hub.extensions,
		hub.categories,
		categoryDetails
	);
	const listingsBreadcrumb = {
		kind: 'building-blocks' as const,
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
			createCollectionPageSchema({
				canonical,
				origin: url.origin,
				companyName,
				name: customTitle,
				description: customDescription,
				mainEntityId: `${canonical}#categories-set`
			}),
			createCategoryTermSetSchema({
				canonical,
				origin: url.origin,
				name: 'Building block categories',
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
		listingsBreadcrumb,
		catalogHubNavCounts
	};
}
