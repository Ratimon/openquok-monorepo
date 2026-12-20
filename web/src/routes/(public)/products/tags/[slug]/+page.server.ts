import { getRootPathPublicProductsTag } from '$lib/area-public/constants/getRootPathPublicProducts';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { loadLaunchProductsHubPage } from '$lib/launch-showcase/server/loadLaunchProductsHubPage.server';
import { formatLaunchProductsFilterHeroTitle } from '$lib/launch-showcase/utils/format/formatLaunchProductsFilterHeroTitle';

export const ssr = true;

export async function load(event) {
	const tagSlug = typeof event.params.slug === 'string' ? event.params.slug : '';
	const tags = await launchShowcaseRepository.listPublicProductTags({ fetch: event.fetch, limit: 200 });
	const detail = tags.find((tag) => tag.slug === tagSlug);

	const tagName = detail?.label ?? tagSlug;
	const heroTitle = formatLaunchProductsFilterHeroTitle(tagName);
	const heroDescription = detail
		? `${detail.count} chart ${detail.count === 1 ? 'listing' : 'listings'} tagged ${tagName}.`
		: `Products tagged ${tagName} on the chart directory.`;

	return loadLaunchProductsHubPage(event, {
		fixedTagSlug: tagSlug,
		heroTitle,
		heroDescription,
		customSlug: getRootPathPublicProductsTag(tagSlug),
		tagTermName: tagName,
		tagTermDescription: heroDescription
	});
}