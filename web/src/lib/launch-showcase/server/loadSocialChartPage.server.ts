import type { ServerLoadEvent } from '@sveltejs/kit';
import type { MetaTagsProps } from 'svelte-meta-tags';

import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { publicCmsSsrFetch } from '$lib/public-cms';
import type { LaunchShowcasePlatformFilter, SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
import { parseSocialChartHubQueryFromUrl } from '$lib/launch-showcase/utils/chart/parseSocialChartHubQuery';
import {
	buildSocialChartCommunityFaqVm,
	type SocialChartCommunityFaqVm
} from '$lib/launch-showcase/constants/socialChartCommunityFaq';
import {
	buildSocialChartHomeHeroVm,
	type SocialChartHomeHeroVm
} from '$lib/launch-showcase/constants/socialChartHomeCopy';
import { createPublicFaqSEOSchema } from '$lib/content/utils/createPublicFaqSEOSchema';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';

export type LoadSocialChartPageOptions = {
	metaTitle: string;
	metaDescription: string;
	customSlug: string;
	rowLimit: number;
	forceTab?: SocialChartHubFilters['tab'];
	/** When true, include centered home hero copy in the load result (`/` only). */
	withHomeHero?: boolean;
	/** When true, attach community-notes FAQ VM and `FAQPage` JSON-LD (`/charts` only). */
	withCommunityFaq?: boolean;
};

export async function loadSocialChartPage(
	event: ServerLoadEvent,
	options: LoadSocialChartPageOptions
) {
	const { url, fetch, parent, cookies } = event;
	const accessToken = cookies.get('access_token');
	const ssrLoggedIn = !!accessToken;

	const { companyInformationPm, marketingInformationPm, footerNavigationLinks, baseMetaTags } =
		await parent();

	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

	const filters = parseSocialChartHubQueryFromUrl(url.searchParams);
	const effectiveTab = options.forceTab ?? filters.tab;
	const platformParam =
		filters.platform === 'all' ? undefined : (filters.platform as LaunchShowcasePlatformFilter);

	const chartVm = await launchShowcaseRepository.getChart({
		fetch: publicCmsSsrFetch(fetch, ssrLoggedIn, accessToken),
		windowDays: filters.windowDays,
		tab: effectiveTab,
		platform: platformParam,
		search: filters.search || undefined,
		limit: options.rowLimit,
		offset: 0
	});

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${options.metaTitle} | ${companyName}`,
		customDescription: options.metaDescription,
		customSlug: options.customSlug,
		requestUrl: url
	});

	const canonical = buildCanonicalUrl(url);
	const pageMetaTags = withCanonicalMetaTags(metaTags, canonical, {
		openGraph: { title: options.metaTitle, description: options.metaDescription },
		twitter: { title: options.metaTitle, description: options.metaDescription }
	}) satisfies MetaTagsProps;

	const communityFaq: SocialChartCommunityFaqVm | undefined = options.withCommunityFaq
		? buildSocialChartCommunityFaqVm()
		: undefined;

	const schemaData = createJsonLdGraph(
		filterNonEmptyJsonLdNodes([
			{
				'@type': 'CollectionPage',
				'@id': `${canonical}#webpage`,
				name: options.metaTitle,
				description: options.metaDescription,
				url: canonical,
				isPartOf: {
					'@type': 'WebSite',
					name: companyName,
					url: url.origin
				}
			},
			communityFaq
				? createPublicFaqSEOSchema({
						pageUrl: `${canonical}#community-notes-faq`,
						name: communityFaq.faqTitle,
						description: communityFaq.faqDescription,
						items: communityFaq.faqItems
					})
				: {}
		])
	);

	const homeHero: SocialChartHomeHeroVm | undefined = options.withHomeHero
		? buildSocialChartHomeHeroVm()
		: undefined;

	return {
		pageMetaTags,
		schemaData,
		footerNavigationLinks,
		chartVm,
		filters: {
			...filters,
			tab: effectiveTab
		},
		...(homeHero ? { homeHero } : {}),
		...(communityFaq ? { communityFaq } : {})
	};
}