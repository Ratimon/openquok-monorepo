import { browser } from '$app/environment';
import type { MetaTagsProps } from 'svelte-meta-tags';

import type {
	ExtensionCardViewModel,
	ExtensionCategoryViewModel,
	ExtensionsHubFilters,
	ExtensionsHubStatsViewModel,
	ExtensionsTagFilterViewModel
} from '$lib/extensions-hub/index';

import type {
	ListingsHubBreadcrumbKind,
	ListingsHubBreadcrumbVariant
} from '$lib/content/utils/buildPublicLandingBreadcrumbItems';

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
			buildingBlocksVm: ExtensionCardViewModel[];
			allBuildingBlocksVm: ExtensionCardViewModel[];
			categoriesVm: ExtensionCategoryViewModel[];
			statsVm: ExtensionsHubStatsViewModel;
			filtersVm: ExtensionsHubFilters;
			tagFilterVm: ExtensionsTagFilterViewModel;
			totalCount: number;
			filteredCount: number;
			page: number;
			itemsPerPage: number;
			totalPages: number;
			schemaData: unknown;
			heroTitle: string;
			heroDescription: string;
			heroSubtitle: string;
			listingsBreadcrumb: {
				kind: ListingsHubBreadcrumbKind;
				variant: ListingsHubBreadcrumbVariant;
				categoryLabel: string | null;
				categorySlug: string | null;
				tagLabel: string | null;
			};
			catalogHubNavCounts: {
				playbooks: number;
				buildingBlocks: number;
			};
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			isLoggedIn: accurateIsLoggedIn,
			currentUser,
			isPlatformAdmin,
			isAdmin,
			isEditor,
			buildingBlocksVm: serverData.buildingBlocksVm,
			allBuildingBlocksVm: serverData.allBuildingBlocksVm,
			categoriesVm: serverData.categoriesVm,
			statsVm: serverData.statsVm,
			filtersVm: serverData.filtersVm,
			tagFilterVm: serverData.tagFilterVm,
			totalCount: serverData.totalCount,
			filteredCount: serverData.filteredCount,
			page: serverData.page,
			itemsPerPage: serverData.itemsPerPage,
			totalPages: serverData.totalPages,
			schemaData: serverData.schemaData,
			heroTitle: serverData.heroTitle,
			heroDescription: serverData.heroDescription,
			heroSubtitle: serverData.heroSubtitle,
			listingsBreadcrumb: serverData.listingsBreadcrumb,
			catalogHubNavCounts: serverData.catalogHubNavCounts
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
