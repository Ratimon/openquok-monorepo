import type { LaunchProductsHubFilters, LaunchProductsHubSort } from '$lib/launch-showcase/launch-showcase.types';

const SORT_VALUES = new Set<LaunchProductsHubSort>(['newest', 'name']);
export const DEFAULT_LAUNCH_PRODUCTS_HUB_SORT: LaunchProductsHubSort = 'newest';

export function parseLaunchProductsHubQueryFiltersFromUrl(
	searchParams: URLSearchParams
): Pick<LaunchProductsHubFilters, 'sort' | 'search'> {
	const sortRaw = searchParams.get('sort');
	const sort =
		sortRaw && SORT_VALUES.has(sortRaw as LaunchProductsHubSort)
			? (sortRaw as LaunchProductsHubSort)
			: DEFAULT_LAUNCH_PRODUCTS_HUB_SORT;
	const search = searchParams.get('q')?.trim();

	return {
		sort,
		...(search ? { search } : {})
	};
}