import {
	LAUNCH_PRODUCTS_HUB_CATEGORIES,
	expandLaunchProductsCategoryTagSlugs
} from '$lib/launch-showcase/constants/launchProductsHubCategories';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import type { LaunchProductsHubCategorySidebarViewModel } from '$lib/launch-showcase/launch-showcase.types';

export async function loadLaunchProductsHubCategoryCounts(
	fetch?: typeof globalThis.fetch
): Promise<LaunchProductsHubCategorySidebarViewModel[]> {
	const results = await Promise.all(
		LAUNCH_PRODUCTS_HUB_CATEGORIES.map(async (category) => {
			const tagSlugs = expandLaunchProductsCategoryTagSlugs(category.slug);
			if (!tagSlugs?.length) {
				return { slug: category.slug, name: category.name, count: 0 };
			}
			const catalog = await launchShowcaseRepository.listPublicProducts({
				fetch,
				tagSlugs,
				sort: 'newest',
				limit: 1,
				offset: 0
			});
			return {
				slug: category.slug,
				name: category.name,
				count: catalog.total
			};
		})
	);
	return results.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}