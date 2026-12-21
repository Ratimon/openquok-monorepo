import { expandLaunchProductsCategoryTagSlugs } from '$lib/launch-showcase/constants/launchProductsHubCategories';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import type {
	LaunchProductsHubCategorySidebarViewModel,
	LaunchProductsHubFilters,
	LaunchShowcaseProductCatalogItemViewModel,
	LaunchShowcaseProductTagViewModel
} from '$lib/launch-showcase/launch-showcase.types';
import { loadLaunchProductsHubCategoryCounts } from '$lib/launch-showcase/utils/hub/loadLaunchProductsHubCategoryCounts';
import {
	toLaunchProductsHubStatsViewModel,
	type LaunchProductsHubStatsViewModel
} from '$lib/launch-showcase/utils/hub/buildLaunchProductsHubStats';
import type { HubListPagination } from '$lib/listings/utils/hubListPagination';

export type ResolveLaunchProductsHubCatalogResult = {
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
	statsVm: LaunchProductsHubStatsViewModel | null;
	tagNotFound: boolean;
	categoryNotFound: boolean;
};

export async function resolveLaunchProductsHubCatalog(options: {
	filters: LaunchProductsHubFilters;
	pagination: HubListPagination;
	fetch?: typeof globalThis.fetch;
	loadHubStats?: boolean;
}): Promise<ResolveLaunchProductsHubCatalogResult> {
	const { filters, pagination, fetch, loadHubStats = false } = options;
	const { page, itemsPerPage } = pagination;
	const offset = (page - 1) * itemsPerPage;

	let categoryNotFound = false;
	let tagSlugsForApi: string[] | undefined;
	if (filters.category?.trim()) {
		tagSlugsForApi = expandLaunchProductsCategoryTagSlugs(filters.category);
		if (!tagSlugsForApi) {
			categoryNotFound = true;
		}
	}

	let tagNotFound = false;
	let singleTagSlug: string | undefined;
	if (filters.tags?.length === 1) {
		singleTagSlug = filters.tags[0]?.trim();
	}

	const [tagsVm, catalog, statsCatalog, categoriesVm, catalogTotal] = await Promise.all([
		launchShowcaseRepository.listPublicProductTags({ fetch, limit: 200 }),
		categoryNotFound || tagNotFound
			? Promise.resolve({
					items: [] as LaunchShowcaseProductCatalogItemViewModel[],
					total: 0,
					limit: itemsPerPage,
					offset,
					sort: filters.sort
				})
			: launchShowcaseRepository.listPublicProducts({
					fetch,
					search: filters.search,
					tagSlug: singleTagSlug,
					tagSlugs: tagSlugsForApi,
					sort: filters.sort,
					limit: itemsPerPage,
					offset
				}),
		loadHubStats
			? launchShowcaseRepository.listPublicProducts({
					fetch,
					sort: 'newest',
					limit: 1,
					offset: 0
				})
			: Promise.resolve(null),
		loadLaunchProductsHubCategoryCounts(fetch),
		launchShowcaseRepository.listPublicProducts({
			fetch,
			sort: 'newest',
			limit: 1,
			offset: 0
		})
	]);

	if (singleTagSlug && !categoryNotFound) {
		const tagExists = tagsVm.some((tag) => tag.slug === singleTagSlug);
		if (!tagExists) {
			tagNotFound = true;
		}
	}

	let productsVm = catalog.items;
	let filteredCount = catalog.total;

	if (tagNotFound && !categoryNotFound) {
		productsVm = [];
		filteredCount = 0;
	}

	const totalPages = Math.max(1, Math.ceil(filteredCount / Math.max(itemsPerPage, 1)));
	const listOffset = offset;

	const statsVm =
		statsCatalog != null ? toLaunchProductsHubStatsViewModel(statsCatalog.total) : null;

	return {
		productsVm,
		tagsVm,
		categoriesVm,
		totalApprovedCount: catalogTotal.total,
		filtersVm: filters,
		filteredCount,
		page,
		itemsPerPage,
		totalPages,
		listOffset,
		statsVm,
		tagNotFound,
		categoryNotFound
	};
}