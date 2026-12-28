import type { IconName } from '$data/icons';
import type { SubscriptionPeriod } from 'openquok-common';

import type {
	PublicPricingCompareRowDefinition,
	PublicPricingCompareRowId
} from '$lib/billing/constants/publicPricingCatalog';
import type { PublicPricingProductLine } from '$lib/billing/constants/publicPricingProductLines';

import { icons } from '$data/icons';
import { listPublicAgentsForHub } from '$lib/content/constants/agents';
import { listPublicChannelsForHub } from '$lib/content/constants/channels';
import { PUBLIC_BROWSER_EXTENSION_STORE_LISTINGS } from '$lib/content/constants/landing/browser-extension-store-listings';
import { listPublicMcpLandingPages } from '$lib/content/constants/mcps';

/** Marketing cadence on `/pricing` (subscriptions, one-time launch SKUs, or both). */
export type PublicPricingCadence = SubscriptionPeriod | 'ONE_TIME' | 'ALL';

/** One-time cadence — launch SKU cards only (no workspace subscription block). */
export function isPublicPricingLaunchView(
	cadence: PublicPricingCadence,
	_productLine: PublicPricingProductLine
): boolean {
	return cadence === 'ONE_TIME';
}

/** Hub “All” cadence — workspace subscriptions and one-time launch deals on one page. */
export function isPublicPricingSubscriptionPlusLaunchLayout(
	cadence: PublicPricingCadence,
	_productLine: PublicPricingProductLine
): boolean {
	return isPublicPricingCombinedCadence(cadence);
}

export function isPublicPricingCombinedCadence(cadence: PublicPricingCadence): boolean {
	return cadence === 'ALL';
}

export function subscriptionPeriodFromCadence(
	cadence: PublicPricingCadence,
	period: SubscriptionPeriod = 'MONTHLY'
): SubscriptionPeriod {
	if (cadence === 'YEARLY') return 'YEARLY';
	if (cadence === 'MONTHLY') return 'MONTHLY';
	if (cadence === 'ALL') return period;
	return 'MONTHLY';
}

/** One-time launch SKU section applies on hub and Launchpad product lines. */
export function showsPublicPricingLaunchDealsSection(productLine: PublicPricingProductLine): boolean {
	return productLine === 'all' || productLine === 'launchpad';
}

/** Social Scheduler and Auto Submit are subscription-only — hide the one-time cadence tab. */
export function allowsPublicPricingOneTimeCadence(productLine: PublicPricingProductLine): boolean {
	return showsPublicPricingLaunchDealsSection(productLine);
}

export type PublicPricingCompareSectionId =
	| 'publish'
	| 'collaborate'
	| 'automate'
	| 'list'
	| 'curate'
	| 'generate'
	| 'analyze'
	| 'support';

export const PUBLIC_PRICING_COMPARE_SECTION_ORDER: readonly PublicPricingCompareSectionId[] = [
	'publish',
	'collaborate',
	'automate',
	'list',
	'curate',
	'generate',
	'analyze',
	'support'
] as const;

export const PUBLIC_PRICING_COMPARE_SECTION_LABELS: Record<
	PublicPricingCompareSectionId,
	string
> = {
	publish: 'Publish',
	collaborate: 'Collaborate',
	automate: 'Automate',
	list: 'List',
	curate: 'Curate',
	generate: 'Generate',
	analyze: 'Analyze',
	support: 'Support'
};

/**
 * Compare-table category per catalog row (`PUBLIC_PRICING_COMPARE_ROWS`).
 * Grouped in `PUBLIC_PRICING_COMPARE_SECTION_ORDER` — add new rows under the right block.
 */
export const PUBLIC_PRICING_COMPARE_ROW_SECTION: Record<
	PublicPricingCompareRowId,
	PublicPricingCompareSectionId
> = {
	// Publish
	posts_per_month: 'publish',
	official_api: 'publish',
	multi_channel_publishing: 'publish',
	post_delays: 'publish',
	post_comments: 'publish',
	repeated_posts: 'publish',

	// Collaborate
	workspaces: 'collaborate',
	channels: 'collaborate',
	team_members: 'collaborate',
	cloud_storage: 'collaborate',
	share_post_preview: 'collaborate',
	group_management: 'collaborate',

	// Automate
	public_api: 'automate',
	oauth_apps: 'automate',
	mcp_server: 'automate',
	browser_extension: 'automate',
	agent_integrations: 'automate',
	internal_plugs: 'automate',
	cross_account_plugs: 'automate',
	global_plugs: 'automate',
	cross_posting: 'automate',

	// List
	directory_business_profiles: 'list',
	directory_extension_autofill: 'list',
	directory_submission_tracking: 'list',
	directory_profile_variants: 'list',
	directory_catalog_dr: 'list',
	subscription_bundled_launch: 'list',
	launchpad_posts_listed_per_week: 'list',
	launchpad_community_note_insights: 'list',

	// Curate
	skill_builder: 'curate',
	photo_editor: 'curate',
	calendar_views: 'curate',
	kanban_views: 'curate',
	file_manager: 'curate',
	reusable_templates: 'curate',
	reusable_signatures: 'curate',
	smart_filter: 'curate',
	dark_light_mode: 'curate',

	// Generate
	ai_writer: 'generate',
	ai_summarizer: 'generate',

	// Analyze
	analytics: 'analyze',
	directory_analytics: 'analyze',
	directory_competitor_domains: 'analyze',

	// Support
	help_articles: 'support',
	email_support: 'support',
	discord_chat: 'support',
	community: 'support'
};

export function publicPricingCompareSectionForRow(
	row: Pick<PublicPricingCompareRowDefinition, 'id'>
): PublicPricingCompareSectionId {
	return PUBLIC_PRICING_COMPARE_ROW_SECTION[row.id];
}

/** In-page fragment for the compare table (`PublicPricingCompareSection`). */
export const PUBLIC_PRICING_COMPARE_TABLE_FRAGMENT_ID = 'pricing-compare';

/** JSON-LD `@id` suffixes and DOM `id` prefix for segmented compare headers. */
export const PUBLIC_PRICING_COMPARE_SCHEMA_FRAGMENT_SUFFIX = {
	sectionsItemList: 'pricing-compare-sections',
	tableOfContents: 'pricing-compare-toc',
	featuresItemList: 'pricing-compare-features'
} as const;

export function publicPricingCompareSectionFragmentId(
	sectionId: PublicPricingCompareSectionId
): string {
	return `pricing-compare-${sectionId}`;
}

export function groupPublicPricingCompareRowsBySection(
	rows: readonly PublicPricingCompareRowDefinition[]
): Map<PublicPricingCompareSectionId, PublicPricingCompareRowDefinition[]> {
	const bySection = new Map<PublicPricingCompareSectionId, PublicPricingCompareRowDefinition[]>();
	for (const sectionId of PUBLIC_PRICING_COMPARE_SECTION_ORDER) {
		bySection.set(sectionId, []);
	}
	for (const row of rows) {
		const sectionId = publicPricingCompareSectionForRow(row);
		bySection.get(sectionId)?.push(row);
	}
	return bySection;
}

export type PublicPricingCompareSectionTheme = {
	icon: IconName;
	/** Left ribbon + header row */
	headerCellClass: string;
	headerIconClass: string;
	headerTitleClass: string;
	/** Feature label column inside the section */
	labelCellClass: string;
	/** Non-featured plan cells inside the section */
	planCellClass: string;
};

export const PUBLIC_PRICING_COMPARE_SECTION_THEMES: Record<
	PublicPricingCompareSectionId,
	PublicPricingCompareSectionTheme
> = {
	publish: {
		icon: icons.Send.name,
		headerCellClass: 'border-l-4 border-l-primary bg-primary/10',
		headerIconClass: 'text-primary',
		headerTitleClass: 'text-primary',
		labelCellClass: 'border-l-4 border-l-primary/40 bg-primary/[0.06]',
		planCellClass: 'bg-primary/[0.04]'
	},
	automate: {
		icon: icons.Bot.name,
		headerCellClass: 'border-l-4 border-l-violet-500 bg-violet-500/10',
		headerIconClass: 'text-violet-600 dark:text-violet-400',
		headerTitleClass: 'text-violet-700 dark:text-violet-300',
		labelCellClass: 'border-l-4 border-l-violet-500/35 bg-violet-500/[0.06]',
		planCellClass: 'bg-violet-500/[0.04]'
	},
	list: {
		icon: icons.List.name,
		headerCellClass: 'border-l-4 border-l-sky-500 bg-sky-500/10',
		headerIconClass: 'text-sky-600 dark:text-sky-400',
		headerTitleClass: 'text-sky-700 dark:text-sky-300',
		labelCellClass: 'border-l-4 border-l-sky-500/35 bg-sky-500/[0.06]',
		planCellClass: 'bg-sky-500/[0.04]'
	},
	curate: {
		icon: icons.Columns3Cog.name,
		headerCellClass: 'border-l-4 border-l-amber-500 bg-amber-500/10',
		headerIconClass: 'text-amber-600 dark:text-amber-400',
		headerTitleClass: 'text-amber-800 dark:text-amber-300',
		labelCellClass: 'border-l-4 border-l-amber-500/35 bg-amber-500/[0.06]',
		planCellClass: 'bg-amber-500/[0.04]'
	},
	generate: {
		icon: icons.Sparkles.name,
		headerCellClass: 'border-l-4 border-l-fuchsia-500 bg-fuchsia-500/10',
		headerIconClass: 'text-fuchsia-600 dark:text-fuchsia-400',
		headerTitleClass: 'text-fuchsia-700 dark:text-fuchsia-300',
		labelCellClass: 'border-l-4 border-l-fuchsia-500/35 bg-fuchsia-500/[0.06]',
		planCellClass: 'bg-fuchsia-500/[0.04]'
	},
	analyze: {
		icon: icons.ChartBar.name,
		headerCellClass: 'border-l-4 border-l-cyan-500 bg-cyan-500/10',
		headerIconClass: 'text-cyan-600 dark:text-cyan-400',
		headerTitleClass: 'text-cyan-800 dark:text-cyan-300',
		labelCellClass: 'border-l-4 border-l-cyan-500/35 bg-cyan-500/[0.06]',
		planCellClass: 'bg-cyan-500/[0.04]'
	},
	collaborate: {
		icon: icons.Users.name,
		headerCellClass: 'border-l-4 border-l-orange-500 bg-orange-500/10',
		headerIconClass: 'text-orange-600 dark:text-orange-400',
		headerTitleClass: 'text-orange-800 dark:text-orange-300',
		labelCellClass: 'border-l-4 border-l-orange-500/35 bg-orange-500/[0.06]',
		planCellClass: 'bg-orange-500/[0.04]'
	},
	support: {
		icon: icons.Handshake.name,
		headerCellClass: 'border-l-4 border-l-slate-500 bg-slate-500/10',
		headerIconClass: 'text-slate-600 dark:text-slate-400',
		headerTitleClass: 'text-slate-700 dark:text-slate-300',
		labelCellClass: 'border-l-4 border-l-slate-500/35 bg-slate-500/[0.06]',
		planCellClass: 'bg-slate-500/[0.04]'
	}
};

export function publicPricingCompareSectionTheme(
	sectionId: PublicPricingCompareSectionId
): PublicPricingCompareSectionTheme {
	return PUBLIC_PRICING_COMPARE_SECTION_THEMES[sectionId];
}

/** MCP clients highlighted on the pricing compare table (hub order–independent). */
const MCP_SERVER_COMPARE_ICON_SLUGS = [
	'cursor',
	'claude-code',
	'chatgpt',
	'codex',
	'warp',
	'claude',
	'vscode-copilot',
	'grok-build'
] as const;

/** Agent hosts + MCP clients for the agent integrations row (AdaptlyPost-style mix). */
const AGENT_INTEGRATIONS_MCP_SLUGS = ['cursor', 'claude-code', 'chatgpt', 'codex'] as const;
const AGENT_INTEGRATIONS_HOST_SLUGS = [
	'openclaw',
	'hermes',
	'grok-bot',
	'dots',
	'claude-duet',
	'gemini'
] as const;

const PLUG_CHANNEL_ICONS: readonly IconName[] = [
	icons.Threads.name,
	icons.X.name,
	icons.LinkedIn.name
];

const SOCIAL_CHANNELS_COMPARE_ICON_LIMIT = 8;
const DEFAULT_AGENT_INTEGRATIONS_COMPARE_ICON_LIMIT = 8;

export type PublicPricingCompareRowLabelIconsOptions = {
	limit?: number;
};

function iconsForSocialChannelsCompareRow(limit: number): IconName[] {
	return listPublicChannelsForHub()
		.map((channel) => channel.icon)
		.slice(0, limit);
}

function iconByAgentSlug(slug: string): IconName | undefined {
	return listPublicAgentsForHub().find((page) => page.slug === slug)?.icon;
}

function iconByMcpSlug(slug: string): IconName | undefined {
	return listPublicMcpLandingPages().find((page) => page.slug === slug)?.icon;
}

function iconsForMcpSlugs(slugs: readonly string[]): IconName[] {
	return slugs.map(iconByMcpSlug).filter((icon): icon is IconName => icon != null);
}

function iconsForAgentSlugs(slugs: readonly string[]): IconName[] {
	return slugs.map(iconByAgentSlug).filter((icon): icon is IconName => icon != null);
}

function interleaveAgentAndMcpIcons(
	mcpSlugs: readonly string[],
	agentSlugs: readonly string[],
	maxCount: number
): IconName[] {
	const mcps = iconsForMcpSlugs(mcpSlugs);
	const agents = iconsForAgentSlugs(agentSlugs);
	const merged: IconName[] = [];
	const steps = Math.max(mcps.length, agents.length);
	for (let i = 0; i < steps && merged.length < maxCount; i++) {
		if (i < mcps.length) merged.push(mcps[i]);
		if (merged.length >= maxCount) break;
		if (i < agents.length) merged.push(agents[i]);
	}
	return merged.slice(0, maxCount);
}

function iconsForAgentIntegrationsCompareRow(limit: number): IconName[] {
	const interleavedSlots = Math.max(0, limit - 1);
	return [
		...interleaveAgentAndMcpIcons(
			AGENT_INTEGRATIONS_MCP_SLUGS,
			AGENT_INTEGRATIONS_HOST_SLUGS,
			interleavedSlots
		),
		icons.Terminal.name
	].slice(0, limit);
}

function defaultIconLimitForRow(rowId: PublicPricingCompareRowId): number | undefined {
	switch (rowId) {
		case 'channels':
			return SOCIAL_CHANNELS_COMPARE_ICON_LIMIT;
		case 'agent_integrations':
			return DEFAULT_AGENT_INTEGRATIONS_COMPARE_ICON_LIMIT;
		default:
			return undefined;
	}
}

const ROW_LABEL_ICON_BUILDERS: Partial<
	Record<PublicPricingCompareRowId, (limit?: number) => readonly IconName[]>
> = {
	mcp_server: () => iconsForMcpSlugs(MCP_SERVER_COMPARE_ICON_SLUGS),
	browser_extension: () =>
		PUBLIC_BROWSER_EXTENSION_STORE_LISTINGS.filter((listing) => listing.available).map(
			(listing) => listing.iconName
		),
	agent_integrations: (limit = DEFAULT_AGENT_INTEGRATIONS_COMPARE_ICON_LIMIT) =>
		iconsForAgentIntegrationsCompareRow(limit),
	channels: (limit = SOCIAL_CHANNELS_COMPARE_ICON_LIMIT) => iconsForSocialChannelsCompareRow(limit),
	internal_plugs: () => [...PLUG_CHANNEL_ICONS]
};

export function publicPricingCompareRowLabelIcons(
	rowId: PublicPricingCompareRowId,
	options?: PublicPricingCompareRowLabelIconsOptions
): readonly IconName[] | undefined {
	const limit = options?.limit ?? defaultIconLimitForRow(rowId);
	const iconsForRow = ROW_LABEL_ICON_BUILDERS[rowId]?.(limit);
	if (!iconsForRow?.length) return undefined;
	return iconsForRow;
}