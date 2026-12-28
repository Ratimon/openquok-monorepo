import { getRootPathPublicPlaybooksTags } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { publicPlaybooksPagePresenter } from '$lib/area-public/index';
import { extensionsHubPresenter } from '$lib/extensions-hub/index';
import { loadPlaybooksHubPage } from '$lib/area-public/server/loadPlaybooksHubPage.server';
import { resolvePlaybooksTagPathFilter } from '$lib/extensions-hub/utils/resolvePlaybooksTagPathFilter';

export const ssr = true;

export async function load(event) {
	const pathSlug = typeof event.params.slug === 'string' ? event.params.slug : '';

	const hub = await publicPlaybooksPagePresenter.loadPlaybooksHubStateless({
		fetch: event.fetch,
		limit: 50
	});
	const tagsCatalog = await extensionsHubPresenter.loadAllTagsVm(event.fetch);
	const tagFilterVm = extensionsHubPresenter.buildStacksTagFilterVm({
		tagsCatalog,
		stacks: hub.stacks
	});

	const resolution = resolvePlaybooksTagPathFilter({ pathSlug, tagsCatalog, tagFilterVm });

	if (resolution.kind === 'tag') {
		return loadPlaybooksHubPage(event, {
			fixedTagSlug: resolution.fixedTagSlug,
			heroTitle: resolution.heroTitle,
			heroDescription: resolution.heroDescription,
			customSlug: `${getRootPathPublicPlaybooksTags()}/${pathSlug}`,
			tagTermName: resolution.subjectLabel,
			tagTermDescription: resolution.heroDescription
		});
	}

	if (resolution.kind === 'group') {
		return loadPlaybooksHubPage(event, {
			fixedTagGroupSlug: resolution.fixedTagGroupSlug,
			heroTitle: resolution.heroTitle,
			heroDescription: resolution.heroDescription,
			customSlug: `${getRootPathPublicPlaybooksTags()}/${pathSlug}`,
			tagTermName: resolution.subjectLabel,
			tagTermDescription: resolution.heroDescription
		});
	}

	return loadPlaybooksHubPage(event, {
		heroTitle: resolution.heroTitle,
		heroDescription: resolution.heroDescription,
		customSlug: `${getRootPathPublicPlaybooksTags()}/${pathSlug}`
	});
}
