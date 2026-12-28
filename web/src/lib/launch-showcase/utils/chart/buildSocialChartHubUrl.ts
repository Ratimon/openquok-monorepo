import { getRootPathPublicCharts } from '$lib/area-public/constants/getRootPathPublicCharts';
import type { SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
import { route } from '$lib/utils/path';

function appendSocialChartQuery(
	params: URLSearchParams,
	filters: Partial<SocialChartHubFilters>,
	options?: { includeTab?: boolean }
) {
	if (filters.search?.trim()) {
		params.set('q', filters.search.trim());
	}
	if (filters.platform && filters.platform !== 'all') {
		params.set('platform', filters.platform);
	}
	if (filters.windowDays && filters.windowDays !== 7) {
		params.set('window', String(filters.windowDays));
	}
	if (options?.includeTab && filters.tab && filters.tab !== 'top') {
		params.set('tab', filters.tab);
	}
}

export function buildSocialChartFiltersUrl(
	basePath: string,
	filters: Partial<SocialChartHubFilters> = {},
	options?: { includeTab?: boolean }
): string {
	const params = new URLSearchParams();
	appendSocialChartQuery(params, filters, options);
	const query = params.toString();
	return query ? `${basePath}?${query}` : basePath;
}

export function buildSocialChartHubPath(filters: Partial<SocialChartHubFilters> = {}): string {
	const chartsPath = route(getRootPathPublicCharts());
	return buildSocialChartFiltersUrl(chartsPath, filters, { includeTab: true });
}