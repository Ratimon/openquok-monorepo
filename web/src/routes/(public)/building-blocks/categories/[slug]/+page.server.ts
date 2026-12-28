import {
	getRootPathPublicBuildingBlocksCategory
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { publicBuildingBlocksPagePresenter } from '$lib/area-public/index';
import { extensionsHubRepository } from '$lib/extensions-hub/index';
import { loadBuildingBlocksHubPage } from '$lib/area-public/server/loadBuildingBlocksHubPage.server';
import { formatBuildingBlocksFilterHeroTitle } from '$lib/extensions-hub/utils/formatBuildingBlocksFilterHeroTitle';

export const ssr = true;

export async function load(event) {
	const categorySlug = typeof event.params.slug === 'string' ? event.params.slug : '';
	const [hub, categoryDetails] = await Promise.all([
		publicBuildingBlocksPagePresenter.loadBuildingBlocksHubStateless({
			fetch: event.fetch,
			limit: 50
		}),
		extensionsHubRepository.getActiveCategories(event.fetch)
	]);
	const detail = categoryDetails.find((category) => category.slug === categorySlug);
	const hubCategory = hub.categories.find((category) => category.slug === categorySlug);

	const categoryName = detail?.name ?? hubCategory?.name ?? categorySlug;
	const heroTitle = formatBuildingBlocksFilterHeroTitle(categoryName);
	const heroDescription =
		detail?.description?.trim() ||
		`Browse skills and MCP building blocks in the ${categoryName} category.`;

	return loadBuildingBlocksHubPage(event, {
		fixedCategorySlug: categorySlug,
		heroTitle,
		heroDescription,
		customSlug: getRootPathPublicBuildingBlocksCategory(categorySlug),
		categoryTermName: categoryName,
		categoryTermDescription: detail?.description?.trim() || undefined
	});
}
