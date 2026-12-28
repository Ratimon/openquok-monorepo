import { getRootPathPublicPlaybooksCategory } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { publicPlaybooksPagePresenter } from '$lib/area-public/index';
import { extensionsHubRepository } from '$lib/extensions-hub/index';
import { loadPlaybooksHubPage } from '$lib/area-public/server/loadPlaybooksHubPage.server';
import { formatPlaybooksFilterHeroTitle } from '$lib/extensions-hub/utils/formatPlaybooksFilterHeroTitle';

export const ssr = true;

export async function load(event) {
	const categorySlug = typeof event.params.slug === 'string' ? event.params.slug : '';
	const [hub, categoryDetails] = await Promise.all([
		publicPlaybooksPagePresenter.loadPlaybooksHubStateless({
			fetch: event.fetch,
			limit: 50
		}),
		extensionsHubRepository.getActiveCategories(event.fetch)
	]);
	const detail = categoryDetails.find((category) => category.slug === categorySlug);
	const hubCategory = hub.categories.find((category) => category.slug === categorySlug);

	const categoryName = detail?.name ?? hubCategory?.name ?? categorySlug;
	const heroTitle = formatPlaybooksFilterHeroTitle(categoryName);
	const heroDescription =
		detail?.description?.trim() || `Browse agent playbooks in the ${categoryName} category.`;

	return loadPlaybooksHubPage(event, {
		fixedCategorySlug: categorySlug,
		heroTitle,
		heroDescription,
		customSlug: getRootPathPublicPlaybooksCategory(categorySlug),
		categoryTermName: categoryName,
		categoryTermDescription: heroDescription
	});
}
