import type { LaunchProductsHubCategory } from '$lib/launch-showcase/constants/launchProductsHubCategories';
import type {
	LaunchShowcaseProductCatalogItemViewModel,
	LaunchShowcaseProductTagViewModel
} from '$lib/launch-showcase/launch-showcase.types';
import { launchProductProfileTagsMatchMemberSlugs } from '$lib/launch-showcase/utils/hub/launchProductProfileTagsMatchMemberSlugs';

export type LaunchProductsCategoryOverviewItem = LaunchProductsHubCategory & { count: number };

export type LaunchProductsTagOverviewItem = LaunchShowcaseProductTagViewModel;

export function buildLaunchProductsCategoryOverview(
	categories: readonly LaunchProductsHubCategory[],
	products: LaunchShowcaseProductCatalogItemViewModel[]
): LaunchProductsCategoryOverviewItem[] {
	return categories.map((category) => {
		const count = products.filter((product) =>
			launchProductProfileTagsMatchMemberSlugs(product.tags, category.tagSlugs)
		).length;
		return { ...category, count };
	});
}

export function buildLaunchProductsTagOverview(
	tags: LaunchShowcaseProductTagViewModel[]
): LaunchProductsTagOverviewItem[] {
	return tags.slice().sort((a, b) => {
		if (b.count !== a.count) return b.count - a.count;
		return a.label.localeCompare(b.label, undefined, { sensitivity: 'base' });
	});
}