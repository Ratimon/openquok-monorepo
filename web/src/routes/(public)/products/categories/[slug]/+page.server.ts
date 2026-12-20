import { error } from '@sveltejs/kit';

import { getRootPathPublicProductsCategory } from '$lib/area-public/constants/getRootPathPublicProducts';
import { getLaunchProductsHubCategoryBySlug } from '$lib/launch-showcase/constants/launchProductsHubCategories';
import { loadLaunchProductsHubPage } from '$lib/launch-showcase/server/loadLaunchProductsHubPage.server';
import { formatLaunchProductsFilterHeroTitle } from '$lib/launch-showcase/utils/format/formatLaunchProductsFilterHeroTitle';

export const ssr = true;

export async function load(event) {
	const categorySlug = typeof event.params.slug === 'string' ? event.params.slug : '';
	const category = getLaunchProductsHubCategoryBySlug(categorySlug);
	if (!category) {
		throw error(404, 'Category not found');
	}

	const heroTitle = formatLaunchProductsFilterHeroTitle(category.name);
	const heroDescription = category.description;

	return loadLaunchProductsHubPage(event, {
		fixedCategorySlug: categorySlug,
		heroTitle,
		heroDescription,
		customSlug: getRootPathPublicProductsCategory(categorySlug),
		categoryTermName: category.name,
		categoryTermDescription: category.description
	});
}