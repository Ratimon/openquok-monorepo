import type {
	LaunchShowcaseChartTab,
	LaunchShowcasePlatformFilter,
	SocialChartHubFilters
} from '$lib/launch-showcase/launch-showcase.types';

const TABS = new Set<LaunchShowcaseChartTab>([
	'top',
	'rising',
	'new',
	'video',
	'text',
	'images',
	'useful_insights'
]);

const PLATFORMS = new Set<LaunchShowcasePlatformFilter>([
	'x',
	'facebook',
	'instagram',
	'threads',
	'tiktok',
	'youtube'
]);

function parseWindowDays(raw: string | null): 7 | 30 | 90 {
	const n = Number(raw);
	if (n === 30 || n === 90) return n;
	return 7;
}

function parseTab(raw: string | null): LaunchShowcaseChartTab {
	const tab = (raw ?? 'top').toLowerCase() as LaunchShowcaseChartTab;
	return TABS.has(tab) ? tab : 'top';
}

function parsePlatform(raw: string | null): LaunchShowcasePlatformFilter | 'all' {
	if (!raw || raw === 'all') return 'all';
	const p = raw.toLowerCase() as LaunchShowcasePlatformFilter;
	return PLATFORMS.has(p) ? p : 'all';
}

export function parseSocialChartHubQueryFromUrl(searchParams: URLSearchParams): SocialChartHubFilters {
	const q = searchParams.get('q')?.trim() ?? searchParams.get('search')?.trim() ?? '';
	return {
		windowDays: parseWindowDays(searchParams.get('window') ?? searchParams.get('windowDays')),
		tab: parseTab(searchParams.get('tab')),
		platform: parsePlatform(searchParams.get('platform')),
		search: q
	};
}