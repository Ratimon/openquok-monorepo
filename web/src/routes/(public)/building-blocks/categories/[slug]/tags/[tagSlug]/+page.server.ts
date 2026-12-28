import {
	getRootPathPublicBuildingBlocksCategoryTag
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { publicBuildingBlocksPagePresenter } from '$lib/area-public/index';
import { extensionsHubPresenter, extensionsHubRepository } from '$lib/extensions-hub/index';
import { loadBuildingBlocksHubPage } from '$lib/area-public/server/loadBuildingBlocksHubPage.server';
import { resolveBuildingBlocksTagPathFilter } from '$lib/extensions-hub/utils/resolveBuildingBlocksTagPathFilter';
import { formatBuildingBlocksFilterHeroTitle } from '$lib/extensions-hub/utils/formatBuildingBlocksFilterHeroTitle';

export const ssr = true;

export async function load(event) {
	const categorySlug = typeof event.params.slug === 'string' ? event.params.slug : '';
	const tagPathSlug = typeof event.params.tagSlug === 'string' ? event.params.tagSlug : '';

	const [hub, categoryDetails, tagsCatalog] = await Promise.all([
		publicBuildingBlocksPagePresenter.loadBuildingBlocksHubStateless({
			fetch: event.fetch,
			limit: 50
		}),
		extensionsHubRepository.getActiveCategories(event.fetch),
		extensionsHubPresenter.loadAllTagsVm(event.fetch)
	]);

	const tagFilterVm = extensionsHubPresenter.buildExtensionsTagFilterVm({
		tagsCatalog,
		extensions: hub.extensions
	});

	const detail = categoryDetails.find((category) => category.slug === categorySlug);
	const hubCategory = hub.categories.find((category) => category.slug === categorySlug);
	const categoryTitle = detail?.name ?? hubCategory?.name ?? categorySlug;

	const tagResolution = resolveBuildingBlocksTagPathFilter({
		pathSlug: tagPathSlug,
		tagsCatalog,
		tagFilterVm
	});

	const tagTitle = tagResolution.subjectLabel;
	const heroTitle = formatBuildingBlocksFilterHeroTitle(categoryTitle, tagTitle);
	const heroDescription =
		tagResolution.kind === 'tag'
			? `Browse ${tagTitle} building blocks in the ${categoryTitle} category.`
			: `Browse ${categoryTitle} building blocks in the ${tagTitle} tag group.`;

	const loadOverrides: Parameters<typeof loadBuildingBlocksHubPage>[1] = {
		fixedCategorySlug: categorySlug,
		heroTitle,
		heroDescription,
		customSlug: getRootPathPublicBuildingBlocksCategoryTag(categorySlug, tagPathSlug),
		categoryTermName: categoryTitle,
		categoryTermDescription: detail?.description?.trim() || null,
		tagTermName: tagTitle,
		tagTermDescription: heroDescription
	};

	if (tagResolution.kind === 'tag') {
		loadOverrides.fixedTagSlug = tagResolution.fixedTagSlug;
	} else if (tagResolution.kind === 'group') {
		loadOverrides.fixedTagGroupSlug = tagResolution.fixedTagGroupSlug;
	}

	return loadBuildingBlocksHubPage(event, loadOverrides);
}
