import { browser } from '$app/environment';
import type { MetaTagsProps } from 'svelte-meta-tags';

import type { ListingCreatorViewModel } from '$lib/extensions-hub/index';
import type { LaunchShowcaseCreatorHelpfulNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';

import type { PageLoad } from './$types';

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
			isLoggedIn: boolean;
			userSlug: string;
			creator: ListingCreatorViewModel;
			displayName: string;
			helpfulNotes: LaunchShowcaseCreatorHelpfulNoteViewModel[];
			schemaData: unknown;
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			isLoggedIn: accurateIsLoggedIn,
			currentUser,
			isPlatformAdmin,
			isAdmin,
			isEditor,
			userSlug: serverData.userSlug,
			creator: serverData.creator,
			displayName: serverData.displayName,
			helpfulNotes: serverData.helpfulNotes,
			schemaData: serverData.schemaData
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