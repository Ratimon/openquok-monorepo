import {
	getRootPathPublicPlaybooksCategoryTag
} from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { publicPlaybooksPagePresenter } from '$lib/area-public/index';
import { extensionsHubPresenter, extensionsHubRepository } from '$lib/extensions-hub/index';
import { loadPlaybooksHubPage } from '$lib/area-public/server/loadPlaybooksHubPage.server';
import { resolvePlaybooksTagPathFilter } from '$lib/extensions-hub/utils/resolvePlaybooksTagPathFilter';
import { formatPlaybooksFilterHeroTitle } from '$lib/extensions-hub/utils/formatPlaybooksFilterHeroTitle';

export const ssr = true;

export async function load(event) {
	const categorySlug = typeof event.params.slug === 'string' ? event.params.slug : '';
	const tagPathSlug = typeof event.params.tagSlug === 'string' ? event.params.tagSlug : '';

	const [hub, categoryDetails, tagsCatalog] = await Promise.all([
		publicPlaybooksPagePresenter.loadPlaybooksHubStateless({
			fetch: event.fetch,
			limit: 50
		}),
		extensionsHubRepository.getActiveCategories(event.fetch),
		extensionsHubPresenter.loadAllTagsVm(event.fetch)
	]);

	const tagFilterVm = extensionsHubPresenter.buildStacksTagFilterVm({
		tagsCatalog,
		stacks: hub.stacks
	});

	const detail = categoryDetails.find((category) => category.slug === categorySlug);
	const hubCategory = hub.categories.find((category) => category.slug === categorySlug);
	const categoryTitle = detail?.name ?? hubCategory?.name ?? categorySlug;

	const tagResolution = resolvePlaybooksTagPathFilter({
		pathSlug: tagPathSlug,
		tagsCatalog,
		tagFilterVm
	});

	const tagTitle = tagResolution.subjectLabel;
	const heroTitle = formatPlaybooksFilterHeroTitle(categoryTitle, tagTitle);
	const heroDescription =
		tagResolution.kind === 'tag'
			? `Browse ${tagTitle} playbooks in the ${categoryTitle} category.`
			: `Browse ${categoryTitle} playbooks in the ${tagTitle} tag group.`;

	const loadOverrides: Parameters<typeof loadPlaybooksHubPage>[1] = {
		fixedCategorySlug: categorySlug,
		heroTitle,
		heroDescription,
		customSlug: getRootPathPublicPlaybooksCategoryTag(categorySlug, tagPathSlug),
		categoryTermName: categoryTitle,
		categoryTermDescription: detail?.description?.trim() || `Agent playbooks in the ${categoryTitle} category.`,
		tagTermName: tagTitle,
		tagTermDescription: tagResolution.heroDescription
	};

	if (tagResolution.kind === 'tag') {
		loadOverrides.fixedTagSlug = tagResolution.fixedTagSlug;
	} else if (tagResolution.kind === 'group') {
		loadOverrides.fixedTagGroupSlug = tagResolution.fixedTagGroupSlug;
	}

	return loadPlaybooksHubPage(event, loadOverrides);
}
