import { DEFAULT_LAUNCH_PRODUCTS_HUB_SORT } from '$lib/launch-showcase/utils/hub/parseLaunchProductsHubQueryFiltersFromUrl';
import { parseHubListPagination } from '$lib/extensions-hub/utils/hubListPagination';

/** Query-driven hub views stay `noindex`; path-only hub, category, and tag pages are indexable. */
export function shouldNoindexLaunchProductsHubListing(url: URL): boolean {
	const { page } = parseHubListPagination(url.searchParams);
	if (page > 1) {
		return true;
	}

	const search = url.searchParams.get('q')?.trim();
	if (search) {
		return true;
	}

	if (url.searchParams.has('ipp')) {
		return true;
	}

	const sortRaw = url.searchParams.get('sort');
	if (sortRaw !== null && sortRaw !== DEFAULT_LAUNCH_PRODUCTS_HUB_SORT) {
		return true;
	}

	return false;
}