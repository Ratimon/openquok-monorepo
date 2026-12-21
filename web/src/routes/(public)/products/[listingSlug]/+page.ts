import type { PageLoad } from './$types';
import type { MetaTagsProps } from 'svelte-meta-tags';

import { browser } from '$app/environment';
import { error } from '@sveltejs/kit';

import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';
import { publicLaunchProductBySlugPagePresenter } from '$lib/area-public/index';

function roleHelpers(currentUser: unknown) {
	const roles =
		currentUser && typeof currentUser === 'object' && 'roles' in currentUser ? currentUser.roles : [];
	const isPlatformAdmin =
		currentUser && typeof currentUser === 'object' && 'isPlatformAdmin' in currentUser
			? Boolean(currentUser.isPlatformAdmin)
			: false;
	const isAdmin = Array.isArray(roles) && roles.includes('admin');
	const isEditor = Array.isArray(roles) && roles.includes('editor');
	return { isPlatformAdmin, isAdmin, isEditor };
}

export const load: PageLoad = async ({ data, url, fetch, parent }) => {
	const parentData = await parent();
	const { isLoggedIn: accurateIsLoggedIn, currentUser } = parentData;
	const { isPlatformAdmin, isAdmin, isEditor } = roleHelpers(currentUser);

	const authOverlay = {
		isLoggedIn: accurateIsLoggedIn,
		currentUser,
		isPlatformAdmin,
		isAdmin,
		isEditor
	};

	const serverData = data as {
		listingSlug: string;
		organizationId: string | null;
		productVm: LaunchShowcaseProductPageViewModel | null;
		deferOwnerPreviewLoad: boolean;
		pageMetaTags: MetaTagsProps;
		schemaData: Record<string, unknown> | null;
		noindex: boolean;
	};

	if (serverData.productVm || !serverData.deferOwnerPreviewLoad) {
		return { ...data, ...authOverlay };
	}
	if (!browser) {
		return { ...data, ...authOverlay };
	}

	const { authenticationRepository } = await import('$lib/user-auth/index');
	await authenticationRepository.checkAuth(fetch);
	if (!authenticationRepository.isAuthenticated()) {
		throw error(404, 'Product not found');
	}

	const organizationId =
		url.searchParams.get('organizationId')?.trim() ||
		(typeof serverData.organizationId === 'string' ? serverData.organizationId : undefined);

	const loaded = await publicLaunchProductBySlugPagePresenter.loadOwnerPreviewForPageStateless({
		listingSlug: serverData.listingSlug,
		organizationId: organizationId || undefined,
		companyInformationPm: parentData.companyInformationPm ?? null,
		marketingInformationPm: parentData.marketingInformationPm ?? null,
		requestUrl: url
	});
	if (!loaded) {
		throw error(404, 'Product not found');
	}

	return {
		...data,
		productVm: loaded.productVm,
		deferOwnerPreviewLoad: false,
		pageMetaTags: loaded.pageMetaTags,
		schemaData: loaded.schemaData,
		noindex: true,
		...authOverlay
	};
};