import type { MetaTagsProps } from 'svelte-meta-tags';
import type { ServerLoadEvent } from '@sveltejs/kit';
import type { DefinedTerm } from 'schema-dts';

import { getRootPathPublicPlaybooks } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { publicPlaybooksPagePresenter } from '$lib/area-public';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { PUBLIC_PLAYBOOKS_HUB } from '$lib/extensions-hub/constants/publicExtensionsHubCopy';
import type { StacksHubFilters } from '$lib/extensions-hub/extensions-hub.types';
import { extensionsHubPresenter } from '$lib/extensions-hub/index';
import {
	buildListingsHubBreadcrumbItems,
	deriveListingsHubBreadcrumbVariant
} from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import { createPublicFaqSEOSchema } from '$lib/content/utils/createPublicFaqSEOSchema';
import {
	createCategoryAboutSchema,
	createCollectionPageSchema,
	createPlaybooksItemListSchema,
	createTagAboutSchema
} from '$lib/extensions-hub/utils/createPlaybooksSeoSchema';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createBreadcrumbListSchema } from '$lib/seo/buildPublicLandingBreadcrumbJsonLd';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';
import { loadCatalogHubNavCountsPeerBuildingBlocks } from '$lib/area-public/server/loadCatalogHubNavCounts.server';
import {
	HUB_LIST_FETCH_LIMIT,
	parseHubListPagination,
	paginateHubList
} from '$lib/extensions-hub/utils/hubListPagination';

type PlaybooksHubLoadOverrides = {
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

export async function loadPlaybooksHubPage(
	event: ServerLoadEvent,
	overrides: PlaybooksHubLoadOverrides = {}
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

	const filters: StacksHubFilters = {
		...publicPlaybooksPagePresenter.parseFiltersFromUrl(url.searchParams)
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

	const hub = await publicPlaybooksPagePresenter.loadPlaybooksHubStateless({
		fetch,
		limit: HUB_LIST_FETCH_LIMIT
	});
	const tagsCatalog = await extensionsHubPresenter.loadAllTagsVm(fetch);
	const tagFilterVm = extensionsHubPresenter.buildStacksTagFilterVm({
		tagsCatalog,
		stacks: hub.stacks
	});
	const filteredPlaybooks = publicPlaybooksPagePresenter.applyClientFilters(hub.stacks, filters, tagFilterVm);

	const { page, itemsPerPage } = parseHubListPagination(url.searchParams);
	const paginatedPlaybooks = paginateHubList(filteredPlaybooks, page, itemsPerPage);

	const statsVm = extensionsHubPresenter.computeStacksHubStats(hub.stacks, hub.categories);

	const catalogHubNavCounts = await loadCatalogHubNavCountsPeerBuildingBlocks(fetch, hub.stacks.length);

	const customTitle = heroTitle ?? PUBLIC_PLAYBOOKS_HUB.title;
	const customDescription = heroDescription ?? PUBLIC_PLAYBOOKS_HUB.description;
	const seoKeywords = PUBLIC_PLAYBOOKS_HUB.seoKeywords.filter(
		(keyword) => typeof keyword === 'string' && keyword.trim().length > 0
	);

	const metaTags = (await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customSlug: customSlug ?? getRootPathPublicPlaybooks(),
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
		kind: 'playbooks' as const,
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
				mainEntityId: `${canonical}#playbooks-list`,
				about: aboutNodes.length > 0 ? aboutNodes : undefined
			}),
			createPlaybooksItemListSchema({
				canonical,
				origin: url.origin,
				name: customTitle,
				description: customDescription,
				playbooks: paginatedPlaybooks.items,
				totalCount: paginatedPlaybooks.count,
				listOffset: paginatedPlaybooks.listOffset
			}),
			...aboutNodes,
			...(fixedCategorySlug || fixedTagSlug || fixedTagGroupSlug
				? []
				: [
						createPublicFaqSEOSchema({
							pageUrl: `${canonical}#faq`,
							name: PUBLIC_PLAYBOOKS_HUB.faqSection.faqTitle,
							description: PUBLIC_PLAYBOOKS_HUB.faqSection.faqDescription,
							items: PUBLIC_PLAYBOOKS_HUB.faqSection.faqItems
						})
					])
		])
	);

	return {
		pageMetaTags,
		isLoggedIn,
		playbooksVm: paginatedPlaybooks.items,
		allPlaybooksVm: hub.stacks,
		categoriesVm: hub.categories,
		statsVm,
		filtersVm: filters,
		tagFilterVm,
		totalCount: hub.totalCount,
		filteredCount: paginatedPlaybooks.count,
		page: paginatedPlaybooks.page,
		itemsPerPage: paginatedPlaybooks.itemsPerPage,
		totalPages: paginatedPlaybooks.totalPages,
		schemaData,
		heroTitle: customTitle,
		heroDescription: customDescription,
		heroSubtitle: PUBLIC_PLAYBOOKS_HUB.subtitle,
		listingsBreadcrumb,
		catalogHubNavCounts
	};
}
