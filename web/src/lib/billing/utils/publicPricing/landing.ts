import type { PaidSubscriptionTier } from 'openquok-common';
import type { PublicPricingProductLine } from '$lib/billing/constants/publicPricingProductLines';


export type PublicPricingLandingPresetId =
	| 'home'
	| 'social-scheduler'
	| 'directory-submission'
	| 'api-posting-hub'
	| 'api-scheduling-hub'
	| 'api-posting-platform'
	| 'api-scheduling-platform';

export type PublicPricingLandingSection = {
	subtitle: string;
	title: string;
	description: string;
};

export type PublicPricingLandingContext = {
	platformLabel?: string;
};

export type PublicPricingLandingPlanOverrides = Partial<
	Record<PaidSubscriptionTier, { tabHeadline?: string }>
>;

type PublicPricingLandingPresetDefinition = {
	section: PublicPricingLandingSection;
	planTabHeadlineOverrides?: PublicPricingLandingPlanOverrides;
	/** When set, `{platformLabel}` in section copy and tab headlines is replaced from context. */
	interpolatePlatformLabel?: boolean;
};

/** Git defaults — keep in sync with `CONFIG_SCHEMA_LANDING_PAGE` PRICING_* fields in config.ts. */
const HOME_SECTION: PublicPricingLandingSection = {
	subtitle: 'Pricings',
	title: 'Find your perfect plan',
	description:
		'Every paid tier includes social scheduling and directory launch on the same workspace. Transparent pricing — cancel anytime. Start with a 7-day free trial, no credit card required.'
};

const SOCIAL_SCHEDULER_SECTION: PublicPricingLandingSection = {
	subtitle: 'Pricing',
	title: 'Plans that scale,your social scheduler',
	description:
		'Every paid tier includes multi-channel scheduling, calendar views, and post analytics in one workspace. Start with a 7-day free trial — no credit card required.'
};

const DIRECTORY_SUBMISSION_SECTION: PublicPricingLandingSection = {
	subtitle: 'Pricing',
	title: 'Directory launch,on every paid plan',
	description:
		'Business profiles, Chrome extension autofill, submission tracking, and directory analytics ship on the same workspace tiers as social scheduling. Start with a 7-day free trial.'
};

const SOCIAL_SCHEDULER_PLAN_OVERRIDES: PublicPricingLandingPlanOverrides = {
	SOLO: {
		tabHeadline:
			'One workspace to draft, schedule, and preview posts across your first channels.'
	},
	TEAM: {
		tabHeadline:
			'Invite teammates per workspace while queues and calendars stay in sync.'
	},
	ULTIMATE: {
		tabHeadline:
			'Run several brands — isolated workspaces, shared billing, one scheduler.'
	},
	MAX: {
		tabHeadline:
			'High-volume publishing across many workspaces when every channel runs on a schedule.'
	}
};

const DIRECTORY_SUBMISSION_PLAN_OVERRIDES: PublicPricingLandingPlanOverrides = {
	SOLO: {
		tabHeadline:
			'Launch from My Products — autofill directory forms and track each listing you submit.'
	},
	TEAM: {
		tabHeadline:
			'Collaborate on profiles and launches while each workspace keeps its own catalog.'
	},
	ULTIMATE: {
		tabHeadline:
			'Multiple products and brands — directory variants and DR tracking per workspace.'
	},
	MAX: {
		tabHeadline:
			'Large launch programs with more competitor domains and workspaces to segment launches.'
	}
};

const API_POSTING_HUB_SECTION: PublicPricingLandingSection = {
	subtitle: 'Pricing',
	title: 'Ship your,posting API,on any plan',
	description:
		'Every paid plan includes Public API access, the Node SDK, MCP tools, and OAuth apps per workspace. Start with a 7-day free trial — no credit card required.'
};

const API_SCHEDULING_HUB_SECTION: PublicPricingLandingSection = {
	subtitle: 'Pricing',
	title: 'Transparent pricing,for your,scheduling API',
	description:
		'Every paid plan includes Public API access, MCP tools, and OAuth apps per workspace. Start with a 7-day free trial — no credit card required.'
};

const API_POSTING_HUB_PLAN_OVERRIDES: PublicPricingLandingPlanOverrides = {
	SOLO: {
		tabHeadline:
			'Wire POST /public/posts from a side project — REST, Node SDK, or MCP in one workspace.'
	},
	TEAM: {
		tabHeadline:
			'OAuth apps per workspace so customers connect channels without your backend holding tokens.'
	},
	ULTIMATE: {
		tabHeadline:
			'Multiple brands and agent workspaces — same API surface, isolated tokens per workspace.'
	},
	MAX: {
		tabHeadline:
			'Extreme API throughput when every connected channel runs on programmatic schedules.'
	}
};

const API_SCHEDULING_HUB_PLAN_OVERRIDES: PublicPricingLandingPlanOverrides = {
	SOLO: {
		tabHeadline: 'Prototype scheduling from curl, SDK, or MCP before you ship to customers.'
	},
	TEAM: {
		tabHeadline:
			'OAuth apps for customer workspaces — queue scheduledAt once, OpenQuok delivers on time.'
	},
	ULTIMATE: {
		tabHeadline:
			'Several brands on one account — isolate workspaces and tokens while keeping one REST API contract.'
	},
	MAX: {
		tabHeadline:
			'High-volume scheduled pipelines across many workspaces without per-seat API limits.'
	}
};

const API_POSTING_PLATFORM_SECTION: PublicPricingLandingSection = {
	subtitle: 'Pricing',
	title: 'Transparent pricing,for {platformLabel},posting API',
	description:
		'Every paid plan includes Public API access, the Node SDK, MCP tools, and OAuth apps per workspace. Publish to {platformLabel} from REST, SDK, or MCP — start with a 7-day free trial, no credit card required.'
};

const API_SCHEDULING_PLATFORM_SECTION: PublicPricingLandingSection = {
	subtitle: 'Pricing',
	title: 'Transparent pricing,for {platformLabel},scheduling API',
	description:
		'Every paid plan includes Public API access, MCP tools, and OAuth apps per workspace. Schedule on {platformLabel} via REST, Node SDK, or MCP — start with a 7-day free trial, no credit card required.'
};

const API_POSTING_PLATFORM_PLAN_OVERRIDES: PublicPricingLandingPlanOverrides = {
	SOLO: {
		tabHeadline:
			'Prototype {platformLabel} posting from curl, SDK, or MCP before you ship to customers.'
	},
	TEAM: {
		tabHeadline:
			'OAuth apps per workspace so customers connect {platformLabel} without your backend holding tokens.'
	},
	ULTIMATE: {
		tabHeadline:
			'Run {platformLabel} alongside other networks — isolated workspaces, one REST API contract.'
	},
	MAX: {
		tabHeadline:
			'High-volume {platformLabel} publishing across many workspaces when throughput is the job.'
	}
};

const API_SCHEDULING_PLATFORM_PLAN_OVERRIDES: PublicPricingLandingPlanOverrides = {
	SOLO: {
		tabHeadline:
			'Prototype {platformLabel} scheduling from curl, SDK, or MCP before you ship to customers.'
	},
	TEAM: {
		tabHeadline:
			'OAuth apps for customer workspaces — queue {platformLabel} posts once, OpenQuok delivers on time.'
	},
	ULTIMATE: {
		tabHeadline:
			'Schedule on {platformLabel} with other brands — isolated tokens per workspace, same API surface.'
	},
	MAX: {
		tabHeadline:
			'High-volume {platformLabel} schedules across many workspaces without per-seat API limits.'
	}
};

const PRESET_DEFINITIONS: Record<PublicPricingLandingPresetId, PublicPricingLandingPresetDefinition> =
	{
		home: {
			section: HOME_SECTION
		},
		'social-scheduler': {
			section: SOCIAL_SCHEDULER_SECTION,
			planTabHeadlineOverrides: SOCIAL_SCHEDULER_PLAN_OVERRIDES
		},
		'directory-submission': {
			section: DIRECTORY_SUBMISSION_SECTION,
			planTabHeadlineOverrides: DIRECTORY_SUBMISSION_PLAN_OVERRIDES
		},
		'api-posting-hub': {
			section: API_POSTING_HUB_SECTION,
			planTabHeadlineOverrides: API_POSTING_HUB_PLAN_OVERRIDES
		},
		'api-scheduling-hub': {
			section: API_SCHEDULING_HUB_SECTION,
			planTabHeadlineOverrides: API_SCHEDULING_HUB_PLAN_OVERRIDES
		},
		'api-posting-platform': {
			section: API_POSTING_PLATFORM_SECTION,
			planTabHeadlineOverrides: API_POSTING_PLATFORM_PLAN_OVERRIDES,
			interpolatePlatformLabel: true
		},
		'api-scheduling-platform': {
			section: API_SCHEDULING_PLATFORM_SECTION,
			planTabHeadlineOverrides: API_SCHEDULING_PLATFORM_PLAN_OVERRIDES,
			interpolatePlatformLabel: true
		}
	};

const PLATFORM_PRESET_HUB_FALLBACK: Partial<
	Record<PublicPricingLandingPresetId, PublicPricingLandingPresetId>
> = {
	'api-posting-platform': 'api-posting-hub',
	'api-scheduling-platform': 'api-scheduling-hub'
};

function interpolatePlatformLabel(text: string, platformLabel: string): string {
	return text.replaceAll('{platformLabel}', platformLabel);
}

function resolvePlatformLabel(context?: PublicPricingLandingContext): string | undefined {
	const label = context?.platformLabel?.trim();
	return label || undefined;
}

function applyPlatformLabelToSection(
	section: PublicPricingLandingSection,
	platformLabel: string
): PublicPricingLandingSection {
	return {
		subtitle: interpolatePlatformLabel(section.subtitle, platformLabel),
		title: interpolatePlatformLabel(section.title, platformLabel),
		description: interpolatePlatformLabel(section.description, platformLabel)
	};
}

function applyPlatformLabelToPlanOverrides(
	overrides: PublicPricingLandingPlanOverrides | undefined,
	platformLabel: string
): PublicPricingLandingPlanOverrides {
	if (!overrides) {
		return {};
	}

	return Object.fromEntries(
		Object.entries(overrides).map(([tier, override]) => [
			tier,
			override?.tabHeadline
				? {
						tabHeadline: interpolatePlatformLabel(override.tabHeadline, platformLabel)
					}
				: override
		])
	) as PublicPricingLandingPlanOverrides;
}

export function getPublicPricingLandingSection(
	presetId: PublicPricingLandingPresetId,
	context?: PublicPricingLandingContext
): PublicPricingLandingSection {
	const preset = PRESET_DEFINITIONS[presetId];
	const platformLabel = resolvePlatformLabel(context);

	if (preset.interpolatePlatformLabel && platformLabel) {
		return applyPlatformLabelToSection(preset.section, platformLabel);
	}

	const fallbackPresetId = PLATFORM_PRESET_HUB_FALLBACK[presetId];
	if (preset.interpolatePlatformLabel && !platformLabel && fallbackPresetId) {
		return getPublicPricingLandingSection(fallbackPresetId);
	}

	return preset.section;
}

export function getPublicPricingLandingPlanOverrides(
	presetId: PublicPricingLandingPresetId,
	context?: PublicPricingLandingContext
): PublicPricingLandingPlanOverrides {
	const preset = PRESET_DEFINITIONS[presetId];
	const platformLabel = resolvePlatformLabel(context);

	if (preset.interpolatePlatformLabel && platformLabel) {
		return applyPlatformLabelToPlanOverrides(preset.planTabHeadlineOverrides, platformLabel);
	}

	const fallbackPresetId = PLATFORM_PRESET_HUB_FALLBACK[presetId];
	if (preset.interpolatePlatformLabel && !platformLabel && fallbackPresetId) {
		return getPublicPricingLandingPlanOverrides(fallbackPresetId);
	}

	return preset.planTabHeadlineOverrides ?? {};
}

/** URL segment under `/pricing` (empty string = hub). */
export type PublicPricingRouteId = 'all' | 'social-scheduler' | 'directory' | 'launchpad';

export type PublicPricingPageHeroCopy = {
	lead: string;
	highlight: string;
	gradient: string;
	description: string;
	subnote: string;
};

export type PublicPricingPageSeoDefinition = {
	routeId: PublicPricingRouteId;
	productLine: PublicPricingProductLine;
	/** Path segment after `/pricing` (omit for hub). */
	pathSegment: '' | 'social-scheduler' | 'directory' | 'launchpad';
	metaTitle: string;
	metaDescription: string;
	keywords: readonly string[];
	breadcrumbLabel: string;
	hero: PublicPricingPageHeroCopy;
};

const ALL_HERO: PublicPricingPageHeroCopy = {
	lead: 'Find your',
	highlight: 'perfect plan',
	gradient: 'that match your needs',
	description:
		'Whether you are a solopreneur, a creator team, or AI practitioner using agent at a scale, we have options that scale with you.',
	subnote:
		'Every paid plan uses official platform APIs, plus Public API, MCP, and OAuth apps per workspace.'
};

const SOCIAL_SCHEDULER_HERO: PublicPricingPageHeroCopy = {
	lead: 'Pricing for your',
	highlight: 'social scheduler',
	gradient: 'on every paid tier',
	description:
		'Compare Solo, Team, Ultimate, and Max for multi-channel scheduling, calendars, post analytics, and agent workflows in one workspace.',
	subnote:
		'Every paid plan includes directory launch on the same workspace — switch to Auto Submit pricing to focus on directory features.'
};

const DIRECTORY_HERO: PublicPricingPageHeroCopy = {
	lead: 'Pricing for',
	highlight: 'directory launch',
	gradient: 'and auto-submit',
	description:
		'Business profiles, extension autofill, submission tracking, domain rating analytics, and competitor domains — on the same plans as social scheduling.',
	subnote:
		'Every paid plan includes social scheduling on the same workspace — switch to Social Scheduler pricing for channel and post limits.'
};

const LAUNCHPAD_HERO: PublicPricingPageHeroCopy = {
	lead: 'Launch on the',
	highlight: 'leaderboard',
	gradient: 'with one-time deals',
	description:
		'Free queue, Standard ($19), and Premium ($59) list your product on the leaderboard and /products page. Credits extend post lists after you hit the weekly cap.',
	subnote:
		'Social scheduler and calendar publish are a separate monthly subscription — switch to Social Scheduler pricing when you need scheduling.'
};

export const PUBLIC_PRICING_PAGE_SEO: Record<PublicPricingRouteId, PublicPricingPageSeoDefinition> = {
	all: {
		routeId: 'all',
		productLine: 'all',
		pathSegment: '',
		metaTitle: 'Pricing',
		metaDescription:
			'Compare OpenQuok plans for individuals, teams, and agencies. Start with a 7-day free trial — schedule social media posts across every connected channel.',
		keywords: [
			'social media scheduler',
			'social media scheduling tool',
			'social media scheduler free',
			'free social media scheduling tools',
			'schedule social media posts'
		],
		breadcrumbLabel: 'Pricing',
		hero: ALL_HERO
	},
	'social-scheduler': {
		routeId: 'social-scheduler',
		productLine: 'social',
		pathSegment: 'social-scheduler',
		metaTitle: 'Social Scheduler Pricing',
		metaDescription:
			'OpenQuok social scheduler pricing for Solo, Team, Ultimate, and Max. Official APIs, calendars, analytics, and agent integrations — 7-day free trial, no credit card to start.',
		keywords: [
			'social media scheduler pricing',
			'social media scheduling tool pricing',
			'schedule social media posts',
			'social media management pricing',
			'multi-channel social scheduler'
		],
		breadcrumbLabel: 'Social scheduler pricing',
		hero: SOCIAL_SCHEDULER_HERO
	},
	directory: {
		routeId: 'directory',
		productLine: 'directory',
		pathSegment: 'directory',
		metaTitle: 'Directory Launch Pricing',
		metaDescription:
			'Pricing for OpenQuok directory launch: business profiles, Chrome extension autofill, submission tracking, domain rating analytics, and competitor domains on paid plans.',
		keywords: [
			'directory submission tool pricing',
			'startup directory listing pricing',
			'domain rating analytics',
			'competitor domain tracking',
			'product directory launch'
		],
		breadcrumbLabel: 'Directory launch pricing',
		hero: DIRECTORY_HERO
	},
	launchpad: {
		routeId: 'launchpad',
		productLine: 'launchpad',
		pathSegment: 'launchpad',
		metaTitle: 'Launchpad Pricing',
		metaDescription:
			'OpenQuok Launchpad pricing: one free launch per workspace, Standard ($19) and Premium ($59) one-time listings, and credit packs ($1 / $100) for extra post lists.',
		keywords: [
			'product launch pricing',
			'startup directory launch',
			'leaderboard listing',
			'one-time product launch',
			'launch queue pricing'
		],
		breadcrumbLabel: 'Launchpad pricing',
		hero: LAUNCHPAD_HERO
	}
};

const PRICING_HUB_PATH = '/pricing';

export function publicPricingPathForRouteId(routeId: PublicPricingRouteId): string {
	const def = PUBLIC_PRICING_PAGE_SEO[routeId];
	if (!def.pathSegment) return PRICING_HUB_PATH;
	return `${PRICING_HUB_PATH}/${def.pathSegment}`;
}

export function publicPricingPathForProductLine(line: PublicPricingProductLine): string {
	if (line === 'social') return publicPricingPathForRouteId('social-scheduler');
	if (line === 'directory') return publicPricingPathForRouteId('directory');
	if (line === 'launchpad') return publicPricingPathForRouteId('launchpad');
	return publicPricingPathForRouteId('all');
}

export function publicPricingRouteIdFromPathname(pathname: string): PublicPricingRouteId | null {
	const normalized = pathname.replace(/\/+$/, '') || '/';
	if (normalized === PRICING_HUB_PATH) return 'all';
	if (normalized === `${PRICING_HUB_PATH}/social-scheduler`) return 'social-scheduler';
	if (normalized === `${PRICING_HUB_PATH}/directory`) return 'directory';
	if (normalized === `${PRICING_HUB_PATH}/launchpad`) return 'launchpad';
	return null;
}

export function publicPricingProductLineFromPathname(pathname: string): PublicPricingProductLine {
	const routeId = publicPricingRouteIdFromPathname(pathname);
	if (!routeId) return 'all';
	return PUBLIC_PRICING_PAGE_SEO[routeId].productLine;
}

export function publicPricingPageSeoForRouteId(routeId: PublicPricingRouteId): PublicPricingPageSeoDefinition {
	return PUBLIC_PRICING_PAGE_SEO[routeId];
}

/** Legacy `?line=` values → canonical pricing paths. */
export function publicPricingRedirectPathForLineQuery(
	line: string | null | undefined
): string | null {
	if (line === 'social') return publicPricingPathForRouteId('social-scheduler');
	if (line === 'directory') return publicPricingPathForRouteId('directory');
	return null;
}
