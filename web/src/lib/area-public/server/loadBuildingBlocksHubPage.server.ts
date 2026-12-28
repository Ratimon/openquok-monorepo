import type { MetaTagsProps } from 'svelte-meta-tags';
import type { ServerLoadEvent } from '@sveltejs/kit';
import type { DefinedTerm } from 'schema-dts';

import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { publicBuildingBlocksPagePresenter } from '$lib/area-public';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { PUBLIC_BUILDING_BLOCKS_HUB } from '$lib/extensions-hub/constants/publicExtensionsHubCopy';
import type { ExtensionsHubFilters } from '$lib/extensions-hub/extensions-hub.types';
import { extensionsHubPresenter } from '$lib/extensions-hub/index';
import {
	buildListingsHubBreadcrumbItems,
	deriveListingsHubBreadcrumbVariant
} from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import { createPublicFaqSEOSchema } from '$lib/content/utils/createPublicFaqSEOSchema';
import {
	createBuildingBlocksItemListSchema,
	createCategoryAboutSchema,
	createCollectionPageSchema,
	createTagAboutSchema
} from '$lib/extensions-hub/utils/createBuildingBlocksSeoSchema';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createBreadcrumbListSchema } from '$lib/seo/buildPublicLandingBreadcrumbJsonLd';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';
import { loadCatalogHubNavCountsPeerPlaybooks } from '$lib/area-public/server/loadCatalogHubNavCounts.server';
import {
	HUB_LIST_FETCH_LIMIT,
	parseHubListPagination,
	paginateHubList
} from '$lib/extensions-hub/utils/hubListPagination';

type BuildingBlocksHubLoadOverrides = {
	fixedCategorySlug?: string;
	fixedTagSlug?: string;
	fixedTagGroupSlug?: string;
	heroTitle?: string;
	heroDescription?: string;
	customSlug?: string;
	categoryTermName?: string;
	categoryTermDescription?: string;
	tagTermName?: string;
	tagTermDescription?: string;
};

export async function loadBuildingBlocksHubPage(
	event: ServerLoadEvent,
	overrides: BuildingBlocksHubLoadOverrides = {}
) {
	const { url, fetch, cookies, parent } = event;
	const {
		fixedCategorySlug,
		fixedTagSlug,
		fixedTagGroupSlug,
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

	const filters: ExtensionsHubFilters = {
		...publicBuildingBlocksPagePresenter.parseFiltersFromUrl(url.searchParams)
	};
	if (fixedCategorySlug) {
		filters.category = fixedCategorySlug;
	}
	if (fixedTagSlug) {
		filters.tags = [fixedTagSlug];
		filters.tagGroup = undefined;
	} else if (fixedTagGroupSlug) {
		filters.tagGroup = fixedTagGroupSlug;
		filters.tags = undefined;
	}

	const hub = await publicBuildingBlocksPagePresenter.loadBuildingBlocksHubStateless({
		fetch,
		limit: HUB_LIST_FETCH_LIMIT
	});
	const tagsCatalog = await extensionsHubPresenter.loadAllTagsVm(fetch);
	const tagFilterVm = extensionsHubPresenter.buildExtensionsTagFilterVm({
		tagsCatalog,
		extensions: hub.extensions
	});
	const filteredBuildingBlocks = publicBuildingBlocksPagePresenter.applyClientFilters(
		hub.extensions,
		filters,
		tagFilterVm
	);

	const { page, itemsPerPage } = parseHubListPagination(url.searchParams);
	const paginatedBuildingBlocks = paginateHubList(filteredBuildingBlocks, page, itemsPerPage);

	const statsVm = extensionsHubPresenter.computeHubStats(hub.extensions, hub.categories);

	const catalogHubNavCounts = await loadCatalogHubNavCountsPeerPlaybooks(
		fetch,
		hub.extensions.length
	);

	const customTitle = heroTitle ?? PUBLIC_BUILDING_BLOCKS_HUB.title;
	const customDescription = heroDescription ?? PUBLIC_BUILDING_BLOCKS_HUB.description;
	const seoKeywords = PUBLIC_BUILDING_BLOCKS_HUB.seoKeywords.filter(
		(keyword) => typeof keyword === 'string' && keyword.trim().length > 0
	);

	const metaTags = (await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customSlug: customSlug ?? getRootPathPublicBuildingBlocks(),
		customTags: seoKeywords,
		requestUrl: url
	})) satisfies MetaTagsProps;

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

	const aboutNodes = [
		fixedCategorySlug
			? createCategoryAboutSchema({
					origin: url.origin,
					slug: fixedCategorySlug,
					name: categoryTermName ?? customTitle,
					description: categoryTermDescription ?? customDescription
				})
			: null,
		fixedTagSlug
			? createTagAboutSchema({
					origin: url.origin,
					slug: fixedTagSlug,
					name: tagTermName ?? customTitle,
					description: tagTermDescription ?? customDescription
				})
			: null,
		fixedTagGroupSlug
			? createTagAboutSchema({
					origin: url.origin,
					slug: fixedTagGroupSlug,
					name: tagTermName ?? customTitle,
					description: tagTermDescription ?? customDescription
				})
			: null
	].filter((node): node is DefinedTerm => node !== null);

	const listingsBreadcrumbVariant = deriveListingsHubBreadcrumbVariant({
		fixedCategorySlug,
		fixedTagSlug,
		fixedTagGroupSlug
	});
	const listingsBreadcrumb = {
		kind: 'building-blocks' as const,
		variant: listingsBreadcrumbVariant,
		categoryLabel: fixedCategorySlug ? (categoryTermName ?? null) : null,
		categorySlug: fixedCategorySlug ?? null,
		tagLabel: fixedTagSlug || fixedTagGroupSlug ? (tagTermName ?? null) : null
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
				mainEntityId: `${canonical}#building-blocks-list`,
				about: aboutNodes.length > 0 ? aboutNodes : undefined
			}),
			createBuildingBlocksItemListSchema({
				canonical,
				origin: url.origin,
				name: customTitle,
				description: customDescription,
				buildingBlocks: paginatedBuildingBlocks.items,
				totalCount: paginatedBuildingBlocks.count,
				listOffset: paginatedBuildingBlocks.listOffset
			}),
			...aboutNodes,
			...(fixedCategorySlug || fixedTagSlug || fixedTagGroupSlug
				? []
				: [
						createPublicFaqSEOSchema({
							pageUrl: `${canonical}#faq`,
							name: PUBLIC_BUILDING_BLOCKS_HUB.faqSection.faqTitle,
							description: PUBLIC_BUILDING_BLOCKS_HUB.faqSection.faqDescription,
							items: PUBLIC_BUILDING_BLOCKS_HUB.faqSection.faqItems
						})
					])
		])
	);

	return {
		pageMetaTags,
		isLoggedIn,
		buildingBlocksVm: paginatedBuildingBlocks.items,
		allBuildingBlocksVm: hub.extensions,
		categoriesVm: hub.categories,
		statsVm,
		filtersVm: filters,
		tagFilterVm,
		totalCount: hub.totalCount,
		filteredCount: paginatedBuildingBlocks.count,
		page: paginatedBuildingBlocks.page,
		itemsPerPage: paginatedBuildingBlocks.itemsPerPage,
		totalPages: paginatedBuildingBlocks.totalPages,
		schemaData,
		heroTitle: customTitle,
		heroDescription: customDescription,
		heroSubtitle: PUBLIC_BUILDING_BLOCKS_HUB.subtitle,
		listingsBreadcrumb,
		catalogHubNavCounts
	};
}
