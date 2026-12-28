import type { LaunchProductsHubFilters } from '$lib/launch-showcase/launch-showcase.types';

export type LaunchProductsHubActiveFilterChip = {
	id: string;
	phrase: string;
	clear: Partial<LaunchProductsHubFilters>;
};

export function buildLaunchProductsHubActiveFilterChips(
	filters: LaunchProductsHubFilters
): LaunchProductsHubActiveFilterChip[] {
	const chips: LaunchProductsHubActiveFilterChip[] = [];
	const search = filters.search?.trim();
	if (search) {
		chips.push({
			id: 'search',
			phrase: `name or tagline matches “${search}”`,
			clear: { search: undefined }
		});
	}
	return chips;
}