import type { MetaTagsProps } from 'svelte-meta-tags';

import { getRootPathPublicPlaybooksTags } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { publicPlaybooksPagePresenter } from '$lib/area-public/index';
import {
	CONFIG_SCHEMA_COMPANY,
	CONFIG_SCHEMA_MARKETING
} from '$lib/config/constants/config';
import { loadCatalogHubNavCountsPeerBuildingBlocks } from '$lib/area-public/server/loadCatalogHubNavCounts.server';
import { extensionsHubPresenter } from '$lib/extensions-hub/index';
import {
	createCollectionPageSchema,
	createTagGroupTermSetSchema,
	createTagTermSetSchema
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

	const customTitle = 'Social Media Playbook Tags';
	const customDescription =
		'Filter scheduling playbooks by platform, content format, and marketing use case.';
	const customSlug = getRootPathPublicPlaybooksTags();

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
	const tagsCatalog = await extensionsHubPresenter.loadAllTagsVm(fetch);
	const tagFilterVm = extensionsHubPresenter.buildStacksTagFilterVm({
		tagsCatalog,
		stacks: hub.stacks
	}	);
	const listingsBreadcrumb = {
		kind: 'playbooks' as const,
		variant: 'tags-index' as const,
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
				mainEntityId: [`${canonical}#tag-groups-set`, `${canonical}#tags-set`]
			}),
			createTagGroupTermSetSchema({
				canonical,
				origin: url.origin,
				name: 'Playbook tag groups',
				description: 'Groups used to organize playbook tags by topic.',
				groups: tagFilterVm.groups
			}),
			createTagTermSetSchema({
				canonical,
				origin: url.origin,
				name: 'Playbook tags',
				description: customDescription,
				tags: tagFilterVm.tags
			})
		])
	);

	return {
		pageMetaTags,
		isLoggedIn,
		tagFilterVm,
		schemaData,
		listingsBreadcrumb,
		catalogHubNavCounts
	};
}
