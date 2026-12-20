import type { PageServerLoad } from './$types';

import {
	SOCIAL_CHART_FULL_PAGE_META_DESCRIPTION,
	SOCIAL_CHART_FULL_PAGE_META_TITLE
} from '$lib/launch-showcase/constants/socialChartHomeCopy';
import { loadSocialChartPage } from '$lib/launch-showcase/server/loadSocialChartPage.server';

export const ssr = true;

export const load: PageServerLoad = async (event) =>
	loadSocialChartPage(event, {
		metaTitle: SOCIAL_CHART_FULL_PAGE_META_TITLE,
		metaDescription: SOCIAL_CHART_FULL_PAGE_META_DESCRIPTION,
		customSlug: 'charts',
		rowLimit: 100,
		withCommunityFaq: true
	});