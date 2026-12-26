import type { IconName } from '$data/icons';
import type { PaidSubscriptionTier, PlanLimits, SubscriptionPeriod } from 'openquok-common';

import type { PublicPricingCadence } from '$lib/billing/constants/publicPricingCadence';
import {
	isPublicPricingLaunchView,
	subscriptionPeriodFromCadence
} from '$lib/billing/constants/publicPricingCadence';
import {
	launchpadCompareCellsForRow,
	PUBLIC_LAUNCHPAD_COMPARE_ROWS,
	PUBLIC_LAUNCHPAD_CREDIT_PLAN_META,
	PUBLIC_LAUNCHPAD_CREDIT_SKU_ORDER,
	PUBLIC_LAUNCHPAD_FEATURED_SKU,
	PUBLIC_LAUNCHPAD_PLAN_META,
	PUBLIC_LAUNCHPAD_SKU_ORDER,
	type PublicPricingLaunchSku
} from '$lib/billing/constants/publicLaunchpadPricingCatalog';
import type { BillingPlanProgrammerModel } from '$lib/billing/Billing.repository.svelte';

import { formatPostsPerMonthLimit } from '$lib/billing/Billing.repository.svelte';
import {
	buildPlanFeatureLinesVm,
	formatTeamMembersPerWorkspaceDisplay,
	teamMembersPerWorkspaceLabel,
	tierDisplayName
} from '$lib/billing/GetBilling.presenter.svelte';
import { formatBytes } from '$lib/medias';
import {
	PUBLIC_PRICING_AI_CARD_FEATURES,
	PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS,
	PUBLIC_PRICING_COMPARE_ROWS,
	PUBLIC_PRICING_FEATURED_TIER,
	PUBLIC_PRICING_PLAN_META,
	PUBLIC_PRICING_TIER_ORDER,
	type PublicPricingCompareRowDefinition
} from '$lib/billing/constants/publicPricingCatalog';
import { publicPricingCompareRowLabelIcons } from '$lib/billing/constants/publicPricingCompareRowLabelIcons';
import {
	groupPublicPricingCompareRowsBySection,
	PUBLIC_PRICING_COMPARE_SECTION_LABELS,
	PUBLIC_PRICING_COMPARE_SECTION_ORDER,
	type PublicPricingCompareSectionId
} from '$lib/billing/constants/publicPricingCompareSections';
import {
	filterCompareRowsByProductLine,
	publicPricingCardFeatureLabels,
	type PublicPricingProductLine
} from '$lib/billing/constants/publicPricingProductLines';
import type { PublicPricingLandingPlanOverrides } from '$lib/billing/constants/publicPricingLandingSectionConfig';
import {
	accountTeamMemberSeatTotal,
	isUnlimitedTeamMembersPerWorkspace,
	planLimitsForTier,
	pricing,
	UNLIMITED_POSTS_PER_MONTH,
} from 'openquok-common';

export type PublicPricingCompareCellViewModel =
	| { kind: 'text'; text: string }
	| { kind: 'included' }
	| { kind: 'excluded' };

export type PublicPricingCompareRowViewModel = {
	id: string;
	label: string;
	tooltip?: string;
	labelIcons?: readonly IconName[];
	cells: Record<string, PublicPricingCompareCellViewModel>;
};

export type PublicPricingPlanCardViewModel = {
	planKey: string;
	tier?: PaidSubscriptionTier;
	sku?: PublicPricingLaunchSku;
	name: string;
	tagline: string;
	monthPrice: number;
	yearPrice: number;
	displayPrice: number;
	periodLabel: string;
	isFeatured: boolean;
	features: string[];
	compareFootnote?: string;
	/** Landing tab detail card headline; falls back to catalog meta when unset. */
	tabHeadline?: string;
};

export type PublicPricingCompareSectionViewModel = {
	id: PublicPricingCompareSectionId;
	title: string;
	rows: PublicPricingCompareRowViewModel[];
};

export type PublicPricingPageViewModel = {
	pricingKind: 'subscription' | 'launch';
	plans: PublicPricingPlanCardViewModel[];
	/** One-time credit SKUs ($1 / $100) shown below launch listing cards. */
	creditPlans?: PublicPricingPlanCardViewModel[];
	compareSections: PublicPricingCompareSectionViewModel[];
	/** Flattened rows (section order → card-feature order within each section). */
	compareRows: PublicPricingCompareRowViewModel[];
	featuredTier: PaidSubscriptionTier;
	featuredPlanKey: string;
};

function planLimitsToBillingPm(tier: PaidSubscriptionTier, limits: PlanLimits): BillingPlanProgrammerModel {
	return {
		tier,
		monthPrice: limits.month_price,
		yearPrice: limits.year_price,
		workspaces: limits.workspaces,
		channelPerWorkspace: limits.channel_per_workspace,
		postsPerMonth: limits.posts_per_month,
		teamMembersPerWorkspace: limits.team_members_per_workspace,
		mediaStorageBytesPerWorkspace: limits.media_storage_bytes_per_workspace,
		sharePostPreview: limits.share_post_preview,
		communityFeatures: limits.community_features,
		publicApi: limits.public_api
	};
}

function totalChannels(limits: PlanLimits): number {
	return Math.max(0, limits.workspaces) * Math.max(0, limits.channel_per_workspace);
}

function formatChannelsCell(limits: PlanLimits): PublicPricingCompareCellViewModel {
	const perWorkspace = limits.channel_per_workspace;
	const total = totalChannels(limits);
	if (limits.workspaces <= 1) return { kind: 'text', text: String(total) };
	return { kind: 'text', text: `${total} (${perWorkspace}/ workspace)` };
}

function formatCloudStorageCell(limits: PlanLimits): PublicPricingCompareCellViewModel {
	const perWorkspaceBytes = limits.media_storage_bytes_per_workspace;
	const totalBytes = perWorkspaceBytes * limits.workspaces;
	const totalLabel = formatBytes(totalBytes);
	if (limits.workspaces <= 1) return { kind: 'text', text: totalLabel };
	return {
		kind: 'text',
		text: `${totalLabel} (${formatBytes(perWorkspaceBytes)}/ workspace)`
	};
}

function formatPerWorkspaceOAuthResourceCell(limits: PlanLimits): PublicPricingCompareCellViewModel {
	if (!limits.public_api) return { kind: 'excluded' };
	const count = limits.workspaces;
	if (count <= 1) return { kind: 'text', text: '1' };
	return { kind: 'text', text: `${count} (1/ workspace)` };
}

function formatTeamMembersCell(limits: PlanLimits): PublicPricingCompareCellViewModel {
	if (isUnlimitedTeamMembersPerWorkspace(limits.team_members_per_workspace)) {
		return { kind: 'text', text: 'Unlimited' };
	}
	const perWorkspace = limits.team_members_per_workspace;
	const total = accountTeamMemberSeatTotal(limits.workspaces, perWorkspace);
	if (total <= 1) {
		return total === 1 ? { kind: 'text', text: '1' } : { kind: 'excluded' };
	}
	if (limits.workspaces <= 1) return { kind: 'text', text: String(total) };
	const perWorkspaceLabel = formatTeamMembersPerWorkspaceDisplay(perWorkspace, { includeYou: false });
	return { kind: 'text', text: `${total} (${perWorkspaceLabel}/ workspace)` };
}

function formatDirectoryCompetitorDomainsCell(limits: PlanLimits): PublicPricingCompareCellViewModel {
	if (!limits.directory_seo_enabled || limits.directory_seo_competitors_per_workspace <= 0) {
		return { kind: 'excluded' };
	}
	const perWorkspace = limits.directory_seo_competitors_per_workspace;
	const total = perWorkspace * limits.workspaces;
	if (limits.workspaces <= 1) return { kind: 'text', text: String(perWorkspace) };
	return { kind: 'text', text: `${total} (${perWorkspace}/ workspace)` };
}

function directoryLaunchFeatureCell(limits: PlanLimits): PublicPricingCompareCellViewModel {
	return limits.directory_launch_enabled ? { kind: 'included' } : { kind: 'excluded' };
}

function directorySeoFeatureCell(limits: PlanLimits): PublicPricingCompareCellViewModel {
	return limits.directory_seo_enabled ? { kind: 'included' } : { kind: 'excluded' };
}

function compareCellForRow(
	rowId: (typeof PUBLIC_PRICING_COMPARE_ROWS)[number]['id'],
	tier: PaidSubscriptionTier,
	limits: PlanLimits
): PublicPricingCompareCellViewModel {
	switch (rowId) {
		case 'workspaces':
			return { kind: 'text', text: String(limits.workspaces) };
		case 'channels':
			return formatChannelsCell(limits);
		case 'posts_per_month':
			return {
				kind: 'text',
				text: formatPublicSchedulingPerMonthLabel(limits.posts_per_month)
			};
		case 'team_members':
			return formatTeamMembersCell(limits);
		case 'share_post_preview':
			return limits.share_post_preview ? { kind: 'included' } : { kind: 'excluded' };
		case 'official_api':
			return { kind: 'included' };
		case 'public_api':
			return limits.public_api ? { kind: 'included' } : { kind: 'excluded' };
		case 'oauth_apps':
		case 'mcp_server':
			return formatPerWorkspaceOAuthResourceCell(limits);
		case 'cloud_storage':
			return formatCloudStorageCell(limits);
		case 'ai_writer':
		case 'ai_summarizer':
			return { kind: 'text', text: 'Unlimited' };
		case 'browser_extension':
			return { kind: 'text', text: 'Chrome, Edge, and Firefox' };
		case 'multi_channel_publishing':
		case 'agent_integrations':
		case 'analytics':
		case 'photo_editor':
		case 'skill_builder':
		case 'calendar_views':
		case 'kanban_views':
		case 'file_manager':
		case 'repeated_posts':
		case 'reusable_templates':
		case 'reusable_signatures':
		case 'smart_filter':
		case 'post_delays':
		case 'post_comments':
		case 'cross_posting':
		case 'internal_plugs':
		case 'cross_account_plugs':
		case 'global_plugs':
		case 'group_management':
		case 'dark_light_mode':
		case 'community':
		case 'help_articles':
		case 'email_support':
		case 'discord_chat':
			return { kind: 'included' };
		case 'directory_business_profiles':
		case 'directory_extension_autofill':
		case 'directory_submission_tracking':
		case 'directory_profile_variants':
			return directoryLaunchFeatureCell(limits);
		case 'directory_analytics':
		case 'directory_catalog_dr':
			return directorySeoFeatureCell(limits);
		case 'directory_competitor_domains':
			return formatDirectoryCompetitorDomainsCell(limits);
		case 'launchpad_posts_listed_per_week':
			return { kind: 'text', text: 'Unlimited' };
		case 'launchpad_community_note_insights':
			return { kind: 'included' };
		case 'subscription_bundled_launch':
			if (STANDARD_BUNDLED_SUBSCRIPTION_TIERS.has(tier)) {
				return { kind: 'text', text: 'Standard' };
			}
			if (PREMIUM_BUNDLED_SUBSCRIPTION_TIERS.has(tier)) {
				return { kind: 'text', text: 'Premium' };
			}
			return { kind: 'excluded' };
		default:
			return { kind: 'excluded' };
	}
}

function isSocialPlanLimitLabel(label: string): boolean {
	const lower = label.toLowerCase();
	return (
		/channel/.test(lower) ||
		/posts per month/.test(lower) ||
		/scheduling per month/.test(lower) ||
		/shareable post preview/.test(lower) ||
		/public api/.test(lower) ||
		/oauth/.test(lower) ||
		/mcp server/.test(lower) ||
		/mcp servers/.test(lower) ||
		/ apps$/.test(lower)
	);
}

function isSharedPlanLimitLabel(label: string): boolean {
	const lower = label.toLowerCase();
	return (
		/agent workspace/.test(lower) ||
		/team member/.test(lower) ||
		/cloud storage/.test(lower)
	);
}

const STANDARD_BUNDLED_SUBSCRIPTION_TIERS = new Set<PaidSubscriptionTier>(['SOLO', 'TEAM']);
const PREMIUM_BUNDLED_SUBSCRIPTION_TIERS = new Set<PaidSubscriptionTier>(['ULTIMATE', 'MAX']);

const PUBLIC_LAUNCHPAD_POST_LISTS_LINE = 'Unlimited post lists per week on Launchpad';

function formatPublicSchedulingPerMonthLabel(postsPerMonth: number): string {
	if (postsPerMonth >= UNLIMITED_POSTS_PER_MONTH) {
		return 'Unlimited scheduling per month';
	}
	return `${formatPostsPerMonthLimit(postsPerMonth)} scheduling per month`;
}

function mapPublicSchedulingFeatureLabel(label: string, postsPerMonth: number): string {
	if (/posts per month/i.test(label)) {
		return formatPublicSchedulingPerMonthLabel(postsPerMonth);
	}
	return label;
}

function injectLaunchpadPostListFeature(
	features: string[],
	productLine: PublicPricingProductLine
): string[] {
	if (productLine === 'directory') return features;
	if (features.some((feature) => /post lists per week on launchpad/i.test(feature))) {
		return features;
	}
	const schedulingIdx = features.findIndex((feature) => /scheduling per month/i.test(feature));
	const insertAt = schedulingIdx >= 0 ? schedulingIdx + 1 : features.length;
	return [
		...features.slice(0, insertAt),
		PUBLIC_LAUNCHPAD_POST_LISTS_LINE,
		...features.slice(insertAt)
	];
}

function subscriptionBundledLaunchCardLabel(tier: PaidSubscriptionTier): string | null {
	if (STANDARD_BUNDLED_SUBSCRIPTION_TIERS.has(tier)) {
		return '1 Standard Launch included (after first paid invoice)';
	}
	if (PREMIUM_BUNDLED_SUBSCRIPTION_TIERS.has(tier)) {
		return '1 Premium Launch included (after first paid invoice)';
	}
	return null;
}

function shouldIncludePlanLimitLabel(label: string, productLine: PublicPricingProductLine): boolean {
	if (productLine === 'all') return true;
	if (isSharedPlanLimitLabel(label)) return true;
	if (productLine === 'launchpad') {
		return false;
	}
	if (productLine === 'social') return isSocialPlanLimitLabel(label);
	return false;
}

function buildLaunchpadSubscriptionCardFeatures(
	tier: PaidSubscriptionTier,
	limits: PlanLimits
): string[] {
	const lines: string[] = [];
	if (limits.workspaces === 1) {
		lines.push('1 agent workspace');
	} else {
		lines.push(`${limits.workspaces} Agent workspaces`);
	}

	const bundledLaunchLabel = subscriptionBundledLaunchCardLabel(tier);
	if (bundledLaunchLabel) {
		lines.push(bundledLaunchLabel);
	}

	lines.push(PUBLIC_LAUNCHPAD_POST_LISTS_LINE);

	const unlimitedPosts = limits.posts_per_month >= UNLIMITED_POSTS_PER_MONTH;
	if (unlimitedPosts) {
		lines.push('Unlimited scheduling per month');
	} else {
		lines.push(formatPublicSchedulingPerMonthLabel(limits.posts_per_month));
	}

	const channelTotal = totalChannels(limits);
	if (limits.workspaces > 1) {
		lines.push(`${channelTotal} channels (${limits.channel_per_workspace}/ Agent workspace)`);
	} else {
		lines.push(channelTotal === 1 ? '1 channel' : `Total ${channelTotal} channels`);
	}

	if (isUnlimitedTeamMembersPerWorkspace(limits.team_members_per_workspace)) {
		lines.push('Unlimited team members');
	}

	lines.push(
		...publicPricingCardFeatureLabels(PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS, 'launchpad')
	);

	if (limits.community_features) {
		lines.push('Community features');
	}

	const seen = new Set<string>();
	return lines.filter((label) => {
		const key = label.toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

function directoryPlanLimitLabels(limits: PlanLimits): string[] {
	if (!limits.directory_seo_enabled || limits.directory_seo_competitors_per_workspace <= 0) {
		return [];
	}
	const perWorkspace = limits.directory_seo_competitors_per_workspace;
	if (limits.workspaces <= 1) {
		return [`${perWorkspace} competitor domains`];
	}
	const total = perWorkspace * limits.workspaces;
	return [`${total} competitor domains (${perWorkspace}/ Agent workspace)`];
}

function buildCardFeatures(
	tier: PaidSubscriptionTier,
	limits: PlanLimits,
	productLine: PublicPricingProductLine = 'all'
): string[] {
	if (productLine === 'launchpad') {
		return buildLaunchpadSubscriptionCardFeatures(tier, limits);
	}

	const pm = planLimitsToBillingPm(tier, limits);
	const limitLines = buildPlanFeatureLinesVm(pm)
		.filter((line) => shouldIncludePlanLimitLabel(line.label, productLine))
		.map((line) => {
			const mapped = mapPublicSchedulingFeatureLabel(line.label, limits.posts_per_month);
			// Channels are capped per workspace; cards should match compare-table formatting.
			if (limits.workspaces > 1 && /^Total \d+ channels$/.test(mapped)) {
				const perWorkspace = limits.channel_per_workspace;
				const total = totalChannels(limits);
				return `${total} channels (${perWorkspace}/ Agent workspace)`;
			}

			// Cloud storage is capped per workspace; show total plus per-workspace allocation.
			if (limits.workspaces > 1 && /^Total .* cloud storage$/.test(mapped)) {
				const perWorkspaceBytes = limits.media_storage_bytes_per_workspace;
				const totalBytes = perWorkspaceBytes * limits.workspaces;
				return `${formatBytes(totalBytes)} cloud storage (${formatBytes(perWorkspaceBytes)}/ Agent workspace)`;
			}

			if (
				limits.workspaces > 1 &&
				!isUnlimitedTeamMembersPerWorkspace(limits.team_members_per_workspace) &&
				mapped === teamMembersPerWorkspaceLabel(limits.team_members_per_workspace)
			) {
				const total = accountTeamMemberSeatTotal(
					limits.workspaces,
					limits.team_members_per_workspace
				);
				return `${mapped} (total of ${total})`;
			}
			return mapped;
		});

	const directoryLimits =
		productLine === 'directory' || productLine === 'all'
			? directoryPlanLimitLabels(limits)
			: [];
	const workspaceIdx = limitLines.findIndex((label) => /agent workspace/i.test(label));
	const withDirectoryLimits =
		directoryLimits.length === 0
			? limitLines
			: workspaceIdx >= 0
				? [
						...limitLines.slice(0, workspaceIdx + 1),
						...directoryLimits,
						...limitLines.slice(workspaceIdx + 1)
					]
				: [...directoryLimits, ...limitLines];

	const bundledLaunchLabel = subscriptionBundledLaunchCardLabel(tier);
	const withBundledLaunch =
		bundledLaunchLabel && (productLine === 'all' || productLine === 'launchpad')
			? (() => {
					const workspaceIdxLaunch = withDirectoryLimits.findIndex((label) =>
						/agent workspace/i.test(label)
					);
					if (workspaceIdxLaunch < 0) {
						return [bundledLaunchLabel, ...withDirectoryLimits];
					}
					return [
						...withDirectoryLimits.slice(0, workspaceIdxLaunch + 1),
						bundledLaunchLabel,
						...withDirectoryLimits.slice(workspaceIdxLaunch + 1)
					];
				})()
			: withDirectoryLimits;

	const teamMembersIdxBundled = withBundledLaunch.findIndex((label) => /team members/i.test(label));
	const postsIdxBundled = withBundledLaunch.findIndex(
		(label) => /posts per month/i.test(label) || /scheduling per month/i.test(label)
	);
	const insertAtBundled =
		teamMembersIdxBundled >= 0
			? teamMembersIdxBundled + 1
			: postsIdxBundled >= 0
				? postsIdxBundled + 1
				: withBundledLaunch.length;
	const aiBullets = productLine === 'directory' ? [] : PUBLIC_PRICING_AI_CARD_FEATURES;
	const withAi = [
		...withBundledLaunch.slice(0, insertAtBundled),
		...aiBullets,
		...withBundledLaunch.slice(insertAtBundled)
	];

	const marketingFeatures = (
		productLine === 'all'
			? [
					...publicPricingCardFeatureLabels(PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS, 'launchpad'),
					...publicPricingCardFeatureLabels(PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS, 'directory'),
					...publicPricingCardFeatureLabels(PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS, 'social')
				]
			: publicPricingCardFeatureLabels(PUBLIC_PRICING_CARD_FEATURE_DEFINITIONS, productLine)
	).filter((label) => {
		if (label.startsWith('Community') && !limits.community_features) return false;
		return true;
	});
	const seen = new Set<string>();
	const merged: string[] = [];
	for (const label of [...withAi, ...marketingFeatures]) {
		const key = label.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		merged.push(label);
	}
	return injectLaunchpadPostListFeature(merged, productLine);
}

function buildCompareFootnote(tier: PaidSubscriptionTier, limits: PlanLimits): string | undefined {
	const unlimitedPosts = limits.posts_per_month >= UNLIMITED_POSTS_PER_MONTH;
	const unlimitedTeam = isUnlimitedTeamMembersPerWorkspace(limits.team_members_per_workspace);

	if (tier === 'MAX') {
		return `${limits.workspaces} Agent workspaces included`;
	}

	if (unlimitedPosts && unlimitedTeam) {
		return `Unlimited scheduling & team members`;
	}

	if (limits.workspaces === 1 && limits.team_members_per_workspace <= 1) {
		return 'Single Agent workspace';
	}

	if (!unlimitedTeam && limits.team_members_per_workspace > 1) {
		return teamMembersPerWorkspaceLabel(limits.team_members_per_workspace);
	}

	return undefined;
}

const PUBLIC_PRICING_COMPARE_ROW_CATALOG_ORDER = new Map(
	PUBLIC_PRICING_COMPARE_ROWS.map((row, index) => [row.id, index])
);

type CompareRowCardFeatureMatcher = (feature: string) => boolean;

const COMPARE_ROW_CARD_FEATURE_MATCHERS: Partial<
	Record<PublicPricingCompareRowDefinition['id'], CompareRowCardFeatureMatcher>
> = {
	workspaces: (feature) => /agent workspace/i.test(feature),
	directory_competitor_domains: (feature) => /competitor domains/i.test(feature),
	team_members: (feature) => /team member/i.test(feature),
	channels: (feature) => /\bchannel/i.test(feature) && !/multi-channel/i.test(feature),
	posts_per_month: (feature) =>
		/posts per month/i.test(feature) || /scheduling per month/i.test(feature),
	cloud_storage: (feature) => /cloud storage/i.test(feature),
	share_post_preview: (feature) => /shareable post preview/i.test(feature),
	public_api: (feature) => /public api/i.test(feature),
	oauth_apps: (feature) => /oauth/i.test(feature),
	mcp_server: (feature) => /mcp server/i.test(feature),
	browser_extension: (feature) => /browser extension/i.test(feature) && !/autofill/i.test(feature),
	ai_writer: (feature) => /ai writer/i.test(feature),
	ai_summarizer: (feature) => /ai summarizer/i.test(feature),
	agent_integrations: (feature) => /^agent integrations$/i.test(feature.trim()),
	directory_business_profiles: (feature) => /business profiles/i.test(feature),
	directory_extension_autofill: (feature) => /browser extension autofill/i.test(feature),
	directory_submission_tracking: (feature) => /directory submission tracking/i.test(feature),
	directory_analytics: (feature) => /domain rating analytics/i.test(feature),
	directory_profile_variants: (feature) => /profile variants/i.test(feature),
	subscription_bundled_launch: (feature) => /(Standard|Premium) Launch included/i.test(feature),
	launchpad_community_note_insights: (feature) =>
		/^curated viral idea$/i.test(feature.trim()),
	community: (feature) => /^community features$/i.test(feature.trim()),
	dark_light_mode: (feature) => /^dark \/ light mode$/i.test(feature.trim()),
	help_articles: (feature) => /^help articles$/i.test(feature.trim()),
	email_support: (feature) => /^email support$/i.test(feature.trim()),
	discord_chat: (feature) => /^discord chat$/i.test(feature.trim())
};

function compareRowCardFeatureIndex(
	row: PublicPricingCompareRowDefinition,
	cardFeatures: readonly string[]
): number {
	const matcher = COMPARE_ROW_CARD_FEATURE_MATCHERS[row.id];
	if (matcher) {
		const index = cardFeatures.findIndex(matcher);
		if (index >= 0) return index;
	}

	const labelLower = row.label.toLowerCase();
	const labelIndex = cardFeatures.findIndex((feature) => {
		const featureLower = feature.toLowerCase();
		return featureLower === labelLower || featureLower.includes(labelLower);
	});
	if (labelIndex >= 0) return labelIndex;

	return Number.POSITIVE_INFINITY;
}

function sortCompareRowsByCardFeatures(
	rows: readonly PublicPricingCompareRowDefinition[],
	cardFeatures: readonly string[]
): PublicPricingCompareRowDefinition[] {
	return [...rows].sort((rowA, rowB) => {
		const indexA = compareRowCardFeatureIndex(rowA, cardFeatures);
		const indexB = compareRowCardFeatureIndex(rowB, cardFeatures);
		if (indexA !== indexB) return indexA - indexB;

		const catalogA = PUBLIC_PRICING_COMPARE_ROW_CATALOG_ORDER.get(rowA.id) ?? 0;
		const catalogB = PUBLIC_PRICING_COMPARE_ROW_CATALOG_ORDER.get(rowB.id) ?? 0;
		return catalogA - catalogB;
	});
}

function mapCompareRowDefinitionToViewModel(
	row: PublicPricingCompareRowDefinition
): PublicPricingCompareRowViewModel {
	const cells: Record<string, PublicPricingCompareCellViewModel> = {};
	for (const tier of PUBLIC_PRICING_TIER_ORDER) {
		cells[tier] = compareCellForRow(row.id, tier, planLimitsForTier(tier));
	}
	return {
		id: row.id,
		label: row.label,
		tooltip: row.tooltip,
		labelIcons: publicPricingCompareRowLabelIcons(row.id),
		cells
	};
}

function buildPublicLaunchCreditPlanCards(): PublicPricingPlanCardViewModel[] {
	return PUBLIC_LAUNCHPAD_CREDIT_SKU_ORDER.map((sku) => {
		const meta = PUBLIC_LAUNCHPAD_CREDIT_PLAN_META[sku];
		return {
			planKey: sku,
			name: meta.name,
			tagline: meta.tagline,
			monthPrice: meta.priceUsd,
			yearPrice: meta.priceUsd,
			displayPrice: meta.priceUsd,
			periodLabel: 'one-time',
			isFeatured: false,
			features: [...meta.features],
			compareFootnote: meta.compareFootnote
		} satisfies PublicPricingPlanCardViewModel;
	});
}

export function buildPublicLaunchPricingPageVm(): PublicPricingPageViewModel {
	const plans = PUBLIC_LAUNCHPAD_SKU_ORDER.map((sku) => {
		const meta = PUBLIC_LAUNCHPAD_PLAN_META[sku];
		return {
			planKey: sku,
			sku,
			name: meta.name,
			tagline: meta.tagline,
			monthPrice: meta.priceUsd,
			yearPrice: meta.priceUsd,
			displayPrice: meta.priceUsd,
			periodLabel: 'one-time',
			isFeatured: sku === PUBLIC_LAUNCHPAD_FEATURED_SKU,
			features: [...meta.features],
			compareFootnote: meta.compareFootnote
		} satisfies PublicPricingPlanCardViewModel;
	});

	const launchRows: PublicPricingCompareRowViewModel[] = PUBLIC_LAUNCHPAD_COMPARE_ROWS.map((row) => ({
		id: row.id,
		label: row.label,
		tooltip: row.tooltip,
		cells: launchpadCompareCellsForRow(row.id)
	}));

	const compareSection: PublicPricingCompareSectionViewModel = {
		id: 'list',
		title: 'Launch',
		rows: launchRows
	};

	return {
		pricingKind: 'launch',
		plans,
		creditPlans: buildPublicLaunchCreditPlanCards(),
		compareSections: [compareSection],
		compareRows: launchRows,
		featuredTier: PUBLIC_PRICING_FEATURED_TIER,
		featuredPlanKey: PUBLIC_LAUNCHPAD_FEATURED_SKU
	};
}

function buildCompareSectionsViewModel(
	visibleCompareRows: readonly PublicPricingCompareRowDefinition[],
	referenceCardFeatures: readonly string[]
): PublicPricingCompareSectionViewModel[] {
	const grouped = groupPublicPricingCompareRowsBySection(visibleCompareRows);
	const sections: PublicPricingCompareSectionViewModel[] = [];

	for (const sectionId of PUBLIC_PRICING_COMPARE_SECTION_ORDER) {
		const sectionRows = grouped.get(sectionId) ?? [];
		if (sectionRows.length === 0) continue;

		const orderedRows = sortCompareRowsByCardFeatures(sectionRows, referenceCardFeatures);
		sections.push({
			id: sectionId,
			title: PUBLIC_PRICING_COMPARE_SECTION_LABELS[sectionId],
			rows: orderedRows.map((row) => mapCompareRowDefinitionToViewModel(row))
		});
	}

	return sections;
}

export class GetPublicPricingPresenter {
	public buildLaunchSectionVm(): PublicPricingPageViewModel {
		return buildPublicLaunchPricingPageVm();
	}

	public buildPageVm(
		cadence: PublicPricingCadence = 'MONTHLY',
		productLine: PublicPricingProductLine = 'all',
		subscriptionPeriod: SubscriptionPeriod = 'MONTHLY'
	): PublicPricingPageViewModel {
		if (isPublicPricingLaunchView(cadence, productLine)) {
			return buildPublicLaunchPricingPageVm();
		}

		const period = subscriptionPeriodFromCadence(cadence, subscriptionPeriod);
		const plans = PUBLIC_PRICING_TIER_ORDER.map((tier) => {
			const limits = planLimitsForTier(tier);
			const meta = PUBLIC_PRICING_PLAN_META[tier];
			const displayPrice = period === 'YEARLY' ? limits.year_price : limits.month_price;
			const periodLabel = period === 'YEARLY' ? '/ year' : '/ mo';
			return {
				planKey: tier,
				tier,
				name: tierDisplayName(tier),
				tagline: meta.tagline,
				monthPrice: limits.month_price,
				yearPrice: limits.year_price,
				displayPrice,
				periodLabel,
				isFeatured: tier === PUBLIC_PRICING_FEATURED_TIER,
				features: buildCardFeatures(tier, limits, productLine),
				compareFootnote: buildCompareFootnote(tier, limits)
			} satisfies PublicPricingPlanCardViewModel;
		});

		const visibleCompareRows = filterCompareRowsByProductLine(PUBLIC_PRICING_COMPARE_ROWS, productLine);
		const referenceCardFeatures = buildCardFeatures(
			PUBLIC_PRICING_FEATURED_TIER,
			planLimitsForTier(PUBLIC_PRICING_FEATURED_TIER),
			productLine
		);
		const compareSections = buildCompareSectionsViewModel(
			visibleCompareRows,
			referenceCardFeatures
		);
		const compareRows = compareSections.flatMap((section) => section.rows);

		return {
			pricingKind: 'subscription',
			plans,
			compareSections,
			compareRows,
			featuredTier: PUBLIC_PRICING_FEATURED_TIER,
			featuredPlanKey: PUBLIC_PRICING_FEATURED_TIER
		};
	}

	public buildLandingTabPlans(
		period: SubscriptionPeriod,
		options?: {
			planMetaOverrides?: PublicPricingLandingPlanOverrides;
			productLine?: PublicPricingProductLine;
		}
	): PublicPricingPlanCardViewModel[] {
		const productLine = options?.productLine ?? 'all';
		const plans = this.buildPageVm(period, productLine).plans;
		const overrides = options?.planMetaOverrides;
		if (!overrides) {
			return plans;
		}

		return plans.map((plan) => {
			const tabHeadline = overrides[plan.tier]?.tabHeadline;
			if (!tabHeadline) {
				return plan;
			}
			return { ...plan, tabHeadline };
		});
	}

	/** Catalog-only PM source for tests and SSR. */
	public listPlanLimitsPm(): Record<PaidSubscriptionTier, PlanLimits> {
		return {
			SOLO: pricing.SOLO,
			TEAM: pricing.TEAM,
			ULTIMATE: pricing.ULTIMATE,
			MAX: pricing.MAX
		};
	}
}
