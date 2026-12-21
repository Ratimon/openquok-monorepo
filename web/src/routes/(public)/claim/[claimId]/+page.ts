import { browser } from '$app/environment';

import type { PageLoad } from './$types';
import type { LaunchShowcasePublicClaimPageViewModel } from '$lib/launch-showcase/launch-showcase.types';
import type { MetaTagsProps } from 'svelte-meta-tags';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { isLoggedIn: accurateIsLoggedIn, currentUser } = parentData;
	const roles =
		currentUser && 'roles' in currentUser ? currentUser.roles : [];
	const isPlatformAdmin = roles?.includes('platform_admin') ?? false;
	const isAdmin = roles?.includes('admin') ?? false;
	const isEditor = roles?.includes('editor') ?? false;

	if (browser && data) {
		const serverData = data as {
			claimVm: LaunchShowcasePublicClaimPageViewModel;
			claimToken: string;
			pageMetaTags: MetaTagsProps;
		};
		return {
			claimVm: serverData.claimVm,
			claimToken: serverData.claimToken,
			pageMetaTags: serverData.pageMetaTags,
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