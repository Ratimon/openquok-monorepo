import {
	getRootPathPublicProducts,
	getRootPathPublicProductsCategory,
	getRootPathPublicProductsTag
} from '$lib/area-public/constants/getRootPathPublicProducts';
import type { LaunchProductsHubFilters } from '$lib/launch-showcase/launch-showcase.types';
import {
	DEFAULT_LAUNCH_PRODUCTS_HUB_SORT,
	parseLaunchProductsHubQueryFiltersFromUrl
} from '$lib/launch-showcase/utils/hub/parseLaunchProductsHubQueryFiltersFromUrl';
import { route } from '$lib/utils/path';

function appendHubQueryParams(filters: LaunchProductsHubFilters): string {
	const params = new URLSearchParams();
	if (filters.sort !== DEFAULT_LAUNCH_PRODUCTS_HUB_SORT) params.set('sort', filters.sort);
	if (filters.search?.trim()) params.set('q', filters.search.trim());
	const query = params.toString();
	return query ? `?${query}` : '';
}

export function resolveLaunchProductsHubPath(filters: LaunchProductsHubFilters): string {
	const category = filters.category?.trim();
	const tag = filters.tags?.length === 1 ? filters.tags[0]?.trim() : undefined;

	if (category) {
		return route(getRootPathPublicProductsCategory(category));
	}
	if (tag) {
		return route(getRootPathPublicProductsTag(tag));
	}
	return route(getRootPathPublicProducts());
}

export function buildLaunchProductsHubNavigationUrl(
	current: LaunchProductsHubFilters,
	overrides: Partial<LaunchProductsHubFilters>
): string {
	const next: LaunchProductsHubFilters = { ...current, ...overrides };
	return `${resolveLaunchProductsHubPath(next)}${appendHubQueryParams(next)}`;
}

export { parseLaunchProductsHubQueryFiltersFromUrl };