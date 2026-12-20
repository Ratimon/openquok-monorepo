import type { LaunchProductsHubSort } from '$lib/launch-showcase/launch-showcase.types';

export type LaunchProductsHubSortOption = {
	id: LaunchProductsHubSort;
	label: string;
	shortLabel: string;
};

export const LAUNCH_PRODUCTS_HUB_SORT_OPTIONS: readonly LaunchProductsHubSortOption[] = [
	{ id: 'newest', label: 'Newest approved first', shortLabel: 'Newest' },
	{ id: 'name', label: 'Name (A–Z)', shortLabel: 'A–Z' }
];

export const DEFAULT_LAUNCH_PRODUCTS_HUB_SORT: LaunchProductsHubSort = 'newest';