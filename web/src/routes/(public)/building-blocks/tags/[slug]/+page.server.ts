import { getRootPathPublicBuildingBlocksTags } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { publicBuildingBlocksPagePresenter } from '$lib/area-public/index';
import { extensionsHubPresenter } from '$lib/extensions-hub/index';
import { loadBuildingBlocksHubPage } from '$lib/area-public/server/loadBuildingBlocksHubPage.server';
import { resolveBuildingBlocksTagPathFilter } from '$lib/extensions-hub/utils/resolveBuildingBlocksTagPathFilter';

export const ssr = true;

export async function load(event) {
	const pathSlug = typeof event.params.slug === 'string' ? event.params.slug : '';

	const hub = await publicBuildingBlocksPagePresenter.loadBuildingBlocksHubStateless({
		fetch: event.fetch,
		limit: 50
	});
	const tagsCatalog = await extensionsHubPresenter.loadAllTagsVm(event.fetch);
	const tagFilterVm = extensionsHubPresenter.buildExtensionsTagFilterVm({
		tagsCatalog,
		extensions: hub.extensions
	});

	const resolution = resolveBuildingBlocksTagPathFilter({ pathSlug, tagsCatalog, tagFilterVm });

	if (resolution.kind === 'tag') {
		return loadBuildingBlocksHubPage(event, {
			fixedTagSlug: resolution.fixedTagSlug,
			heroTitle: resolution.heroTitle,
			heroDescription: resolution.heroDescription,
			customSlug: `${getRootPathPublicBuildingBlocksTags()}/${pathSlug}`,
			tagTermName: resolution.subjectLabel,
			tagTermDescription: resolution.heroDescription
		});
	}

	if (resolution.kind === 'group') {
		return loadBuildingBlocksHubPage(event, {
			fixedTagGroupSlug: resolution.fixedTagGroupSlug,
			heroTitle: resolution.heroTitle,
			heroDescription: resolution.heroDescription,
			customSlug: `${getRootPathPublicBuildingBlocksTags()}/${pathSlug}`,
			tagTermName: resolution.subjectLabel,
			tagTermDescription: resolution.heroDescription
		});
	}

	return loadBuildingBlocksHubPage(event, {
		heroTitle: resolution.heroTitle,
		heroDescription: resolution.heroDescription,
		customSlug: `${getRootPathPublicBuildingBlocksTags()}/${pathSlug}`
	});
}
