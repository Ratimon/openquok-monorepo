export type SocialChartHomeHeroVm = {
	title: string;
	tagline: string;
	support: string;
	searchPlaceholder: string;
};

export const SOCIAL_CHART_HOME_HERO_TITLE =
	"What's winning this week?\nShip content only you can write";

export const SOCIAL_CHART_HOME_HERO_TAGLINE =
	'Ranked Reels, Shorts, and viral posts by real view gain on social platforms—study the hook, not a word-for-word copy.';

export const SOCIAL_CHART_HOME_HERO_SUPPORT =
	'Filter by platform and 7, 30, or 90-day windows. Search by business or caption, draft originals, and queue with Grok Bot, Claude Duet, OpenClaw—or the scheduler.';

export const SOCIAL_CHART_HOME_HERO_SEARCH_PLACEHOLDER =
	'Business name, caption, or product URL (e.g. openquok.com/products/acme)';

/** SSR copy for `/` chart hero — single source for server load and fallbacks. */
export function buildSocialChartHomeHeroVm(): SocialChartHomeHeroVm {
	return {
		title: SOCIAL_CHART_HOME_HERO_TITLE,
		tagline: SOCIAL_CHART_HOME_HERO_TAGLINE,
		support: SOCIAL_CHART_HOME_HERO_SUPPORT,
		searchPlaceholder: SOCIAL_CHART_HOME_HERO_SEARCH_PLACEHOLDER
	};
}

export const SOCIAL_CHART_HOME_META_TITLE = 'Social chart — what is winning on social this week';

export const SOCIAL_CHART_HOME_META_DESCRIPTION =
	'Ranked Reels, Shorts, and posts by view gain. Study viral hooks, draft originals, and schedule across channels with AI agents or the OpenQuok scheduler.';

export const SOCIAL_CHART_FULL_PAGE_META_TITLE = 'Full social chart';

export const SOCIAL_CHART_FULL_PAGE_META_DESCRIPTION =
	'Browse the full vitality chart: Top, Rising, New, video, text, image posts, and posts with helpful community notes.';

/** Stacked hero title for `/charts` (dictionary highlights in `landingHeroTheme`). */
export const SOCIAL_CHART_FULL_PAGE_HERO_TITLE =
	'Browse the full social chart\nTop, Rising, New, and viral posts';

export const SOCIAL_CHART_TOP_THREE_HEADING = "This Week's Top 3 Performers";

export const SOCIAL_CHART_SEE_FULL_CHART_LABEL = 'See the Full Chart';

export const SOCIAL_CHART_HOME_LEFT_NAV_TITLE = 'Chart navigation';

export const SOCIAL_CHART_HOME_LEFT_SUBMIT_TITLE = 'List your launch';

export const SOCIAL_CHART_HOME_LEFT_SUBMIT_BODY =
	'Connect social accounts, prove post ownership, and enter the ranked chart.';

export const SOCIAL_CHART_HOME_LEFT_SIGNIN_TITLE = 'Join the chart';

export const SOCIAL_CHART_HOME_LEFT_SIGNIN_BODY =
	'Sign in to follow businesses, add community notes, and track your own listings.';