import { browser } from '$app/environment';
import type { MetaTagsProps } from 'svelte-meta-tags';

import type {
	ListingsHubBreadcrumbKind,
	ListingsHubBreadcrumbVariant
} from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import type {
	LaunchProductsHubCategorySidebarViewModel,
	LaunchProductsHubFilters,
	LaunchShowcaseProductCatalogItemViewModel,
	LaunchShowcaseProductTagViewModel
} from '$lib/launch-showcase/launch-showcase.types';
import type { LaunchProductsHubStatsViewModel } from '$lib/launch-showcase/utils/hub/buildLaunchProductsHubStats';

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
			productsVm: LaunchShowcaseProductCatalogItemViewModel[];
			tagsVm: LaunchShowcaseProductTagViewModel[];
			categoriesVm: LaunchProductsHubCategorySidebarViewModel[];
			totalApprovedCount: number;
			filtersVm: LaunchProductsHubFilters;
			filteredCount: number;
			page: number;
			itemsPerPage: number;
			totalPages: number;
			listOffset: number;
			schemaData: unknown;
			heroTitle: string;
			heroDescription: string;
			heroSubtitle: string;
			statsVm?: LaunchProductsHubStatsViewModel | null;
			listingsBreadcrumb: {
				kind: ListingsHubBreadcrumbKind;
				variant: ListingsHubBreadcrumbVariant;
				categoryLabel: string | null;
				categorySlug: string | null;
				tagLabel: string | null;
			};
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			isLoggedIn: accurateIsLoggedIn,
			currentUser,
			isPlatformAdmin,
			isAdmin,
			isEditor,
			productsVm: serverData.productsVm,
			tagsVm: serverData.tagsVm,
			categoriesVm: serverData.categoriesVm,
			totalApprovedCount: serverData.totalApprovedCount,
			filtersVm: serverData.filtersVm,
			filteredCount: serverData.filteredCount,
			page: serverData.page,
			itemsPerPage: serverData.itemsPerPage,
			totalPages: serverData.totalPages,
			listOffset: serverData.listOffset,
			schemaData: serverData.schemaData,
			heroTitle: serverData.heroTitle,
			heroDescription: serverData.heroDescription,
			heroSubtitle: serverData.heroSubtitle,
			statsVm: serverData.statsVm ?? null,
			listingsBreadcrumb: serverData.listingsBreadcrumb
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