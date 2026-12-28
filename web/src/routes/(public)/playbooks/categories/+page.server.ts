import type { MetaTagsProps } from 'svelte-meta-tags';

import { getRootPathPublicPlaybooksCategories } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { loadCatalogHubNavCountsPeerBuildingBlocks } from '$lib/area-public/server/loadCatalogHubNavCounts.server';
import { publicPlaybooksPagePresenter } from '$lib/area-public/index';
import {
	CONFIG_SCHEMA_COMPANY,
	CONFIG_SCHEMA_MARKETING
} from '$lib/config/constants/config';
import { extensionsHubPresenter, extensionsHubRepository } from '$lib/extensions-hub/index';
import {
	createCategoryTermSetSchema,
	createCollectionPageSchema
} from '$lib/extensions-hub/utils/createPlaybooksSeoSchema';
import { PUBLIC_PLAYBOOKS_HUB } from '$lib/extensions-hub/constants/publicExtensionsHubCopy';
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

	const customTitle = 'Social Media Playbook Categories';
	const customDescription =
		'Browse playbook categories for social media scheduling — marketing workflows grouped by topic, platform, and content format.';
	const customSlug = getRootPathPublicPlaybooksCategories();

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customTags: [...PUBLIC_PLAYBOOKS_HUB.seoKeywords],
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

	const hub = await publicPlaybooksPagePresenter.loadPlaybooksHubStateless({ fetch, limit: 50 });
	const catalogHubNavCounts = await loadCatalogHubNavCountsPeerBuildingBlocks(fetch, hub.stacks.length);
	const categoryDetails = await extensionsHubRepository.getActiveCategories(fetch);
	const categories = extensionsHubPresenter.buildStackCategoriesOverviewVm(
		hub.stacks,
		hub.categories,
		categoryDetails
	);
	const listingsBreadcrumb = {
		kind: 'playbooks' as const,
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
				name: 'Playbook categories',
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
