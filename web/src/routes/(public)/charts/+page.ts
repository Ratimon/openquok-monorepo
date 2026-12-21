import type { MetaTagsProps } from 'svelte-meta-tags';

import type { SocialChartCommunityFaqVm } from '$lib/launch-showcase/constants/socialChartCommunityFaq';
import type { LaunchShowcaseChartViewModel, SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
import type { PageLoad } from './$types';

import { browser } from '$app/environment';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { isLoggedIn: accurateIsLoggedIn, currentUser } = parentData;

	const roles = currentUser && 'roles' in currentUser ? currentUser.roles : [];
	const isPlatformAdmin = currentUser?.isPlatformAdmin || false;
	const isAdmin = roles?.includes('admin') || false;
	const isEditor = roles?.includes('editor') || false;

	if (browser && data) {
		const serverData = data as {
			pageMetaTags: MetaTagsProps;
			schemaData: Record<string, unknown>;
			chartVm: LaunchShowcaseChartViewModel;
			filters: SocialChartHubFilters;
			communityFaq: SocialChartCommunityFaqVm;
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			schemaData: serverData.schemaData,
			chartVm: serverData.chartVm,
			filters: serverData.filters,
			communityFaq: serverData.communityFaq,
			isLoggedIn: accurateIsLoggedIn,
			currentUser,
			isPlatformAdmin,
			isAdmin,
			isEditor
		};
	}

	return {
		...data,
		isLoggedIn: accurateIsLoggedIn,
		currentUser,
		isPlatformAdmin,
		isAdmin,
		isEditor
	};
};