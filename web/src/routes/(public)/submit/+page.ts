import { browser } from '$app/environment';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { isLoggedIn, currentUser, isPlatformAdmin, isAdmin, isEditor } = parentData as {
		isLoggedIn?: boolean;
		currentUser?: unknown;
		isPlatformAdmin?: boolean;
		isAdmin?: boolean;
		isEditor?: boolean;
	};

	if (browser && data) {
		return {
			...data,
			isLoggedIn,
			currentUser,
			isPlatformAdmin,
			isAdmin,
			isEditor
		};
	}

	return { ...data, isLoggedIn, currentUser, isPlatformAdmin, isAdmin, isEditor };
};