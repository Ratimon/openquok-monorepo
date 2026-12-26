import type { MetaTagsProps } from 'svelte-meta-tags';

import { getRootPathPublicProductsTags } from '$lib/area-public/constants/getRootPathPublicProducts';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { buildListingsHubBreadcrumbItems } from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { buildLaunchProductsTagOverview } from '$lib/launch-showcase/utils/hub/buildLaunchProductsOverviewCounts';
import {
	createLaunchProductsCollectionPageSchema,
	createLaunchProductsTagTermSetSchema
} from '$lib/launch-showcase/utils/seo/createLaunchProductsSeoSchema';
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

	const customTitle = 'Product chart tags';
	const customDescription =
		'Browse live product listings by profile tag — each tag page lists approved products that use that label.';
	const customSlug = getRootPathPublicProductsTags();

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

	const tagRows = await launchShowcaseRepository.listPublicProductTags({ fetch, limit: 500 });
	const tags = buildLaunchProductsTagOverview(tagRows);

	const listingsBreadcrumb = {
		kind: 'products' as const,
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
			createLaunchProductsCollectionPageSchema({
				canonical,
				origin: url.origin,
				companyName,
				name: customTitle,
				description: customDescription,
				mainEntityId: `${canonical}#tags-set`
			}),
			createLaunchProductsTagTermSetSchema({
				canonical,
				origin: url.origin,
				name: 'Product chart tags',
				description: customDescription,
				tags
			})
		])
	);

	return {
		pageMetaTags,
		isLoggedIn,
		tags,
		schemaData,
		listingsBreadcrumb
	};
}