import {
	faqHrefDocs,
	faqLink,
	faqLinkChromeWebStore,
	OPENQUOK_GITHUB_REPO_HREF,
	publicFaqHref
} from '$lib/content/utils/publicFaqLinks';

export type PublicFaqItemId =
	| 'switch-from-buffer-hootsuite'
	| 'try-free'
	| 'self-host-openquok'
	| 'schedule-posts'
	| 'manage-social-media'
	| 'agent-workspace'
	| 'multi-workspace'
	| 'oauth-app-counts'
	| 'ai-writer-summarizer'
	| 'refund'
	| 'change-plans'
	| 'cloud-billing'
	| 'agent-host-vs-mcp-billing'
	| 'what-is-mcp'
	| 'mcp-oauth-app'
	| 'what-is-channel'
	| 'duplicate-platform-channels'
	| 'team-members'
	| 'reach-official-api'
	| 'repeated-posts'
	| 'templates'
	| 'signatures'
	| 'analytics'
	| 'schedule-comments-threads'
	| 'what-are-plugs'
	| 'plugs-platform-support'
	| 'delay-between-posts'
	| 'too-many-channels'
	| 'openquok-social-media-management'
	| 'openquok-directory-submission-tool'
	| 'directory-launch-software-not-agency'
	| 'compare-both-social-and-directory';

export type PublicFaqItem = {
	/** Set on git defaults; CMS overrides may omit. */
	id?: PublicFaqItemId;
	title: string;
	description: string;
};

export { OPENQUOK_GITHUB_REPO_HREF };

/**
 * `/pricing` FAQ — billing, limits, and plan features only.
 * Order is display order; copy always comes from {@link PUBLIC_FAQ_ITEMS}.
 */
export const PUBLIC_PRICING_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'try-free',
	'self-host-openquok',
	'agent-workspace',
	'multi-workspace',
	'oauth-app-counts',
	'ai-writer-summarizer',
	'what-is-channel',
	'duplicate-platform-channels',
	'team-members',
	'refund',
	'change-plans',
	'cloud-billing',
	'agent-host-vs-mcp-billing',
	'templates',
	'signatures',
	'analytics',
	'repeated-posts',
	'what-are-plugs',
	'too-many-channels'
];

/** Default Q&A copy when `public_faq.ITEMS` is missing from stored config. */
export const PUBLIC_FAQ_ITEMS: readonly PublicFaqItem[] = [
	{
		id: 'switch-from-buffer-hootsuite',
		title: 'Why switch from Buffer or Hootsuite?',
		description:
			`Buffer and Hootsuite often charge per seat for calendar basics. OpenQuok gives you channels, scheduling, and multi-channel publish in one workspace. Agents can draft through MCP, the CLI, or the API — you approve before anything goes live. Compare ${faqLink(publicFaqHref.compareOpenquokBuffer, 'OpenQuok vs Buffer')}, ${faqLink(publicFaqHref.compareOpenquokHootsuite, 'OpenQuok vs Hootsuite')}, or ${faqLink(publicFaqHref.compare, 'all comparisons')}.`
	},
	{
		id: 'try-free',
		title: 'Can I try OpenQuok for free?',
		description:
			`Yes. OpenQuok offers one 7-day free trial per payment customer so you can run social media accounts on auto-pilot before you subscribe the plan. Create an account and start today — no credit card required. Canceling and resubscribing, or creating another workspace, does not grant a second trial. Plan limits are on ${faqLink(publicFaqHref.pricing, 'Pricing')} and in the ${faqLink(publicFaqHref.billingLimits, 'billing limits guide')}; trial rules are in the ${faqLink(publicFaqHref.cloudTrial, 'Cloud trial guide')}.`
	},
	{
		id: 'self-host-openquok',
		title: 'Can I self-host OpenQuok?',
		description:
			`Yes. OpenQuok is a ${faqLink(publicFaqHref.selfHostingLanding, 'free alternative social media scheduler')} — ${faqLink(OPENQUOK_GITHUB_REPO_HREF, 'open source on GitHub')} with no software fee when you operate it yourself. Pick your path: ${faqLink(publicFaqHref.cloud, 'hosted cloud plan')}, ${faqLink(publicFaqHref.dockerCompose, 'Docker Compose self-host')}, or ${faqLink(publicFaqHref.productionDeployment, 'production deployment on your own cloud')}. ${faqLink(publicFaqHref.cloud, 'OpenQuok Cloud')} uses ${faqLink(publicFaqHref.billing, 'Stripe billing')}; operator paths do not. For CLI device login without API keys on the agent host, see the ${faqLink(publicFaqHref.blogSelfHost, 'CLI device-login walkthrough')}.`
	},
	{
		id: 'schedule-posts',
		title: 'How do I schedule social media posts with OpenQuok?',
		description:
			`${faqLink(publicFaqHref.connectChannelsGuide, 'Connect channels')}, write in ${faqLink(publicFaqHref.docsCreatingPosts, 'Creating posts')}, then pick a time on the ${faqLink(publicFaqHref.docsCalendar, 'calendar')} or ${faqLink(publicFaqHref.docsKanban, 'kanban')}. Agents can use the ${faqLink(publicFaqHref.cliGettingStarted, 'CLI')}, ${faqLink(publicFaqHref.agentSetupGuides, 'agent setup guides')}, or ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup guides')}. From Chrome, install ${faqLinkChromeWebStore()} and draft from the ${faqLink(publicFaqHref.browserExtensionLanding, 'browser extension')} side panel without opening the dashboard every time.`
	},
	{
		id: 'manage-social-media',
		title: 'How do I manage social media with OpenQuok?',
		description:
			`${faqLink(publicFaqHref.connectChannelsGuide, 'Connect channels')} to your workspace. Manage drafts and scheduled posts on the ${faqLink(publicFaqHref.docsCalendar, 'calendar')} or ${faqLink(publicFaqHref.docsKanban, 'kanban')}. Review and approve posts before they publish. Schedule or draft from any tab with the ${faqLink(publicFaqHref.browserExtensionLanding, 'OpenQuok browser extension')} — ${faqLinkChromeWebStore()} on Chrome — or stay in the dashboard. See ${faqLink(publicFaqHref.channels, 'supported channels')} for every network you can connect.`
	},
	{
		id: 'agent-workspace',
		title: 'What is the agent workspace?',
		description:
			`A workspace holds your channels, posts, and team in one place. Use separate workspaces for different brands or clients. See the ${faqLink(publicFaqHref.docsGlossary, 'Glossary')}. Limits are on ${faqLink(publicFaqHref.pricing, 'Pricing')} and ${faqLink(publicFaqHref.billingLimits, 'billing limits')}. Agent hosts: ${faqLink(publicFaqHref.agents, 'Agents')}.`
	},
	{
		id: 'multi-workspace',
		title: "Why should I use OpenQuok's multi-workspace?",
		description:
			`Use one workspace per client or brand. Each workspace keeps its own channels and sign-in details separate. That lowers the risk that an AI agent hallucinates posts to the wrong account. See ${faqLink(publicFaqHref.pricing, 'plan workspace counts')}, ${faqLink(publicFaqHref.billingLimits, 'billing limits')}, and ${faqLink(publicFaqHref.compare, 'how we compare')}. Agencies group channels by client in the ${faqLink(publicFaqHref.blogTeamCollaboration, 'team collaboration walkthrough')}.`
	},
	{
		id: 'oauth-app-counts',
		title: 'What do OAuth app counts on pricing plans mean?',
		description:
			`Each workspace has one OAuth app. The count matches your plan — see ${faqLink(publicFaqHref.pricing, 'pricing plans')} and ${faqLink(publicFaqHref.billingLimits, 'billing limits')}. Need another app? Add a workspace. Register under ${faqLink(publicFaqHref.docsDevelopers, 'Developers')} or ${faqLink(publicFaqHref.oauthApps, 'OAuth2 for apps')}.`
	},
	{
		id: 'ai-writer-summarizer',
		title: 'What are Unlimited AI Writer and AI Summarizer?',
		description:
			`They draft or shorten captions in your browser on supported Chromium builds. Text stays on your device. The feature is experimental. See ${faqLink(publicFaqHref.docsAiGeneration, 'AI generation in the composer')}.`
	},
	{
		id: 'refund',
		title: 'Can I get a refund?',
		description:
			`Within 7 days of payment, you can request a refund if you have not used the product during that billing period. Email support from your account email with your workspace name and billing date. If you have used the product during that period, contact support and we will work with you on a fair resolution. Full details are in the ${faqLink(faqHrefDocs('billing/refunds-and-support'), 'Refunds and support')} guide and the ${faqLink(publicFaqHref.billing, 'billing overview')}. Self-hosted deployments follow your own billing policies.`
	},
	{
		id: 'change-plans',
		title: 'Can I change plans later?',
		description:
			`Yes. Upgrade or downgrade from account billing settings. Proration and timing follow your Stripe subscription when cloud billing is enabled. Read ${faqLink(publicFaqHref.billingSubscription, 'Subscription')} and ${faqLink(publicFaqHref.billingDowngrades, 'Downgrades')} before you shrink a plan. Current tiers are on ${faqLink(publicFaqHref.pricing, 'Pricing')}.`
	},
	{
		id: 'cloud-billing',
		title: 'Where do I manage OpenQuok Cloud billing?',
		description:
			`Workspace owners open <a href="/account/billing">Billing</a> from the account menu. The ${faqLink(publicFaqHref.billing, 'billing guide')} covers ${faqLink(publicFaqHref.billingSubscription, 'subscriptions')}, ${faqLink(publicFaqHref.billingLimits, 'limits')}, downgrades, promotion codes, and refunds. Compare hosted OpenQuok with self-host in ${faqLink(publicFaqHref.cloud, 'OpenQuok Cloud')}.`
	},
	{
		id: 'agent-host-vs-mcp-billing',
		title: 'How do I pay for agent hosts vs MCP clients?',
		description:
			`OpenQuok bills separately from your LLM and from agent host fees. OpenQuok covers workspaces and scheduling. See ${faqLink(publicFaqHref.agentSetupGuides, 'agent setup guides')} and ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup guides')}.`
	},
	{
		id: 'what-is-mcp',
		title: 'What is MCP and how does OpenQuok use it?',
		description:
			`MCP (Model Context Protocol) lets AI assistants connect to the tools you use. Connect OpenQuok in your MCP client and your agent can list channels, read platform rules, and schedule posts without opening the dashboard. Start with ${faqLink(publicFaqHref.mcpGettingStarted, 'MCP getting started')} or a ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup guide')}.`
	},
	{
		id: 'mcp-oauth-app',
		title: 'How does MCP relate to my OAuth app?',
		description:
			`Each workspace has one MCP endpoint. It uses the same token as the ${faqLink(publicFaqHref.publicApi, 'Public API')}. Create the app under ${faqLink(publicFaqHref.docsDevelopers, 'Developers')}, then follow ${faqLink(publicFaqHref.oauthApps, 'OAuth2 for apps')} and ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup')}.`
	},
	{
		id: 'what-is-channel',
		title: 'What counts as a channel?',
		description:
			`A channel is one connected social account (Facebook, Instagram, LinkedIn, TikTok, YouTube, Threads, and more). ${faqLink(publicFaqHref.connectChannelsGuide, 'Connect channels')} in the dashboard. Browse networks on ${faqLink(publicFaqHref.channels, 'Supported channels')}.`
	},
	{
		id: 'duplicate-platform-channels',
		title: 'Can I connect 2 channels to the same platform?',
		description:
			`Yes. Example: SOLO plan can connect 15 total accounts, all of them can be tiktok accounts. Totals are on ${faqLink(publicFaqHref.pricing, 'Pricing')} and in ${faqLink(publicFaqHref.billingLimits, 'billing limits')}.`
	},
	{
		id: 'team-members',
		title: 'How does team member work?',
		description:
			`You invite people to a workspace. They can draft and schedule within your plan seat limit. See ${faqLink(publicFaqHref.docsTeam, 'Team')}, ${faqLink(publicFaqHref.docsApprovals, 'Approvals')} for shareable preview links, and ${faqLink(publicFaqHref.billingLimits, 'billing limits')}. For workspaces, clients, and client review without a login, read the ${faqLink(publicFaqHref.blogTeamCollaboration, 'team collaboration walkthrough')}.`
	},
	{
		id: 'reach-official-api',
		title: 'Will my post get less reach or banned if I use multi-channel publishing with OpenQuok?',
		description:
			`No. OpenQuok publishes through each network’s official API. Reach should match posting in the native app. See ${faqLink(publicFaqHref.docsConnectRules, 'Connect rules')}.`
	},
	{
		id: 'repeated-posts',
		title: 'How does repeated posts work',
		description:
			`Set a repeat cadence on a post. OpenQuok schedules the next run after each publish. See ${faqLink(publicFaqHref.docsSchedulingRepeat, 'Repeating a post')} and ${faqLink(publicFaqHref.docsKanban, 'Kanban')}. Agents: ${faqLink(publicFaqHref.cliManagingPosts, 'CLI post commands')}.`
	},
	{
		id: 'templates',
		title: 'What are reusable templates and how does it work?',
		description:
			`Templates save your usual channels, captions, and media as a preset. Pick one when you start a post. See ${faqLink(publicFaqHref.docsTemplates, 'Templates')} and how teams share presets in the ${faqLink(publicFaqHref.blogTeamCollaboration, 'team collaboration walkthrough')}.`
	},
	{
		id: 'signatures',
		title: 'What are reusable signatures and how does it work?',
		description:
			`Signatures are reusable sign-offs (hashtags, links, promos) you insert from the composer. See ${faqLink(publicFaqHref.docsSignatures, 'Signatures')} and the ${faqLink(publicFaqHref.blogTeamCollaboration, 'team collaboration walkthrough')}.`
	},
	{
		id: 'analytics',
		title: 'What analytics does OpenQuok offer?',
		description:
			`Track impressions, engagement, and trends per post and workspace. See ${faqLink(publicFaqHref.docsInsights, 'Insights')}, the ${faqLink(publicFaqHref.cliAnalytics, 'analytics CLI')}, or ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP')}.`
	},
	{
		id: 'schedule-comments-threads',
		title: 'Can I schedule comments or threads',
		description:
			`Yes. Add follow-up rows with optional delays in the composer. See ${faqLink(publicFaqHref.docsThreadsComments, 'Threads and comments')}.`
	},
	{
		id: 'what-are-plugs',
		title: 'What are OpenQuok plugs?',
		description:
			`Plugs run automated steps after a post goes live. They do not change your caption. See the ${faqLink(faqHrefDocs('automations/plugs'), 'Plugs overview')}.`
	},
	{
		id: 'plugs-platform-support',
		title: 'Which social platforms support plugs?',
		description:
			`Support varies by network and plug type. See the table in the ${faqLink(faqHrefDocs('automations/plugs'), 'Plugs overview')}.`
	},
	{
		id: 'delay-between-posts',
		title: 'What is the delay feature between posts?',
		description:
			`Set a delay on each follow-up row so parts publish minutes or hours apart. See ${faqLink(publicFaqHref.docsThreadsComments, 'Threads and comments')}.`
	},
	{
		id: 'too-many-channels',
		title: 'I have connnected too many channels, what should I do?',
		description:
			`Link channels to business profiles by client or brand, or disable ones you do not need. See ${faqLink(publicFaqHref.docsBusinessProfiles, 'Business profiles')} and ${faqLink(publicFaqHref.docsManageChannels, 'Manage channels')}. API: ${faqLink(publicFaqHref.channelGroups, 'List business profiles')}.`
	},
	{
		id: 'openquok-social-media-management',
		title: 'How does OpenQuok handle social media management?',
		description:
			`OpenQuok connects channels, a calendar, kanban, and an approval queue in one workspace. Agents can draft through ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP')}, the ${faqLink(publicFaqHref.cliGettingStarted, 'CLI')}, or ${faqLink(publicFaqHref.agents, 'agent hosts')}. You approve before anything publishes. Schedule from Chrome with ${faqLinkChromeWebStore()} and the ${faqLink(publicFaqHref.browserExtensionLanding, 'browser extension')} side panel. Read the full workflow on ${faqLink(publicFaqHref.socialMediaManagementLanding, 'Social media management')} and browse ${faqLink(publicFaqHref.channels, 'supported channels')}.`
	},
	{
		id: 'openquok-directory-submission-tool',
		title: 'How does OpenQuok directory launch work?',
		description:
			`OpenQuok is DIY directory launch software. You build business profiles, autofill forms with the ${faqLink(publicFaqHref.browserExtensionLanding, 'browser extension')} — install from ${faqLinkChromeWebStore()} on Chrome — and track each submission. We do not run a done-for-you campaign for you. Start on the ${faqLink(publicFaqHref.directorySubmissionToolLanding, 'Directory submission tool')} page, follow ${faqLink(faqHrefDocs('directory-submission'), 'directory submission docs')}, and pick targets in ${faqLink(publicFaqHref.buildBacklinks, 'Build backlinks')}.`
	},
	{
		id: 'directory-launch-software-not-agency',
		title: 'Do you submit directories for me like a $300 agency?',
		description:
			`No. OpenQuok is software plus your review — not a done-for-you team. You keep directory logins and approve every form. You avoid agency fees that often start around $300 on public pricing pages while still moving faster than copy-paste alone. See the ${faqLink(publicFaqHref.directorySubmissionToolLanding, 'Directory submission tool')} overview and ${faqLink(publicFaqHref.pricing, 'pricing')} for workspace plans.`
	},
	{
		id: 'compare-both-social-and-directory',
		title: 'Can I use OpenQuok for social scheduling and directory launch?',
		description:
			`Yes. Both workflows live in the same product. Use ${faqLink(publicFaqHref.socialMediaManagementLanding, 'Social media management')} for channels, agents, and approvals — including the ${faqLink(publicFaqHref.browserExtensionLanding, 'browser extension')} side panel after ${faqLinkChromeWebStore()}. Use ${faqLink(publicFaqHref.directorySubmissionToolLanding, 'Directory submission tool')} for business profiles, extension autofill on directory sites, and submission tracking. One workspace can hold social channels and directory launch work for the same brand.`
	}
];

const PUBLIC_FAQ_ITEM_BY_ID = Object.fromEntries(
	PUBLIC_FAQ_ITEMS.map((item) => [item.id, item])
) as Record<PublicFaqItemId, PublicFaqItem>;

export function resolvePublicFaqItemsByIds(ids: readonly PublicFaqItemId[]): PublicFaqItem[] {
	return ids
		.map((id) => PUBLIC_FAQ_ITEM_BY_ID[id])
		.filter((item): item is PublicFaqItem => item != null);
}

export type MergePublicGeneralFaqOptions = {
	/** When true, shared general items appear before tailored copy (e.g. `/channels/{slug}`). */
	generalFirst?: boolean;
};

/** Dedupe by `id` and exact `title`; earlier lists win. */
export function mergePublicFaqItemsUnique(
	...lists: readonly (readonly PublicFaqItem[])[]
): PublicFaqItem[] {
	const seenIds = new Set<PublicFaqItemId>();
	const seenTitles = new Set<string>();
	const merged: PublicFaqItem[] = [];

	for (const list of lists) {
		for (const item of list) {
			if (item.id && seenIds.has(item.id)) continue;
			if (seenTitles.has(item.title)) continue;
			if (item.id) seenIds.add(item.id);
			seenTitles.add(item.title);
			merged.push(item);
		}
	}

	return merged;
}

function mergePublicGeneralFaqItems(
	tailoredItems: readonly PublicFaqItem[],
	generalIds: readonly PublicFaqItemId[],
	options?: MergePublicGeneralFaqOptions
): PublicFaqItem[] {
	const general = resolvePublicFaqItemsByIds(generalIds);
	return options?.generalFirst
		? mergePublicFaqItemsUnique(general, tailoredItems)
		: mergePublicFaqItemsUnique(tailoredItems, general);
}

/**
 * Merges curated git-default FAQ items with page-specific copy.
 * Default order: tailored first, then general. Use `{ generalFirst: true }` for channel slug pages.
 */
export function appendPublicGeneralFaqItems(
	tailoredItems: readonly PublicFaqItem[],
	generalIds: readonly PublicFaqItemId[],
	options?: MergePublicGeneralFaqOptions
): PublicFaqItem[] {
	return mergePublicGeneralFaqItems(tailoredItems, generalIds, options);
}

/** Curated `/pricing` FAQ — same copy as {@link PUBLIC_FAQ_ITEMS}, billing and plan features only. */
export function getPublicPricingFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_PRICING_FAQ_ITEM_IDS);
}

/** `/agents` hub — MCP primer, trial, scheduling (billing stays on tailored hub copy). */
export const PUBLIC_AGENTS_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'what-is-mcp',
	'try-free',
	'schedule-posts'
];

/** `/social-media-management` — shared catalog first; page-specific copy appended after. */
export const PUBLIC_SOCIAL_AUTOPILOT_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'switch-from-buffer-hootsuite',
	'try-free',
	'self-host-openquok',
	'schedule-posts',
	'manage-social-media',
	'agent-workspace',
	'multi-workspace',
	'what-is-mcp',
	'agent-host-vs-mcp-billing',
	'what-is-channel',
	'duplicate-platform-channels',
	'team-members',
	'reach-official-api',
	'repeated-posts',
	'templates',
	'analytics',
	'schedule-comments-threads',
	'what-are-plugs',
	'ai-writer-summarizer'
];

/** `/agents/{slug}` host landings — trial and scheduling; MCP is covered per host (and on `/agents`). */
export const PUBLIC_AGENT_HOST_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'try-free',
	'schedule-posts'
];

/** `/self-hosting` — operator paths, trial, cloud billing contrast. */
export const PUBLIC_SELF_HOSTING_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'self-host-openquok',
	'try-free',
	'cloud-billing'
];

/** `/channels` hub. */
export const PUBLIC_CHANNELS_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'what-is-channel',
	'schedule-posts',
	'try-free'
];

/** `/tools` hub. */
export const PUBLIC_TOOLS_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'schedule-posts',
	'try-free',
	'ai-writer-summarizer'
];

/** `/tools/best-time-to-post` hub and channel pages — timing tests only (no composer AI). */
export const PUBLIC_BEST_TIME_TO_POST_TOOL_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'schedule-posts',
	'try-free'
];

/** `/compare` hub. */
export const PUBLIC_COMPARE_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'switch-from-buffer-hootsuite',
	'try-free',
	'multi-workspace'
];

/** `/alternatives` hub. */
export const PUBLIC_ALTERNATIVES_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'try-free',
	'multi-workspace',
	'compare-both-social-and-directory'
];

/** `/compare/{productA}/{productB}` — social scheduler pairs (OpenQuok vs Hootsuite, Buffer, …). */
export const PUBLIC_COMPARE_DETAIL_SOCIAL_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'switch-from-buffer-hootsuite',
	'try-free',
	'multi-workspace',
	'schedule-posts',
	'what-is-mcp',
	'reach-official-api',
	'openquok-social-media-management',
	'openquok-directory-submission-tool',
	'compare-both-social-and-directory'
];

/** `/alternatives/{slug}` social targets — excludes generic Buffer/Hootsuite switch (built per target). */
export const PUBLIC_ALTERNATIVES_DETAIL_SOCIAL_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'try-free',
	'multi-workspace',
	'schedule-posts',
	'what-is-mcp',
	'reach-official-api',
	'openquok-social-media-management',
	'openquok-directory-submission-tool',
	'compare-both-social-and-directory'
];

/** `/compare/{social-scheduler}/{directory-service}` — cross product line pairs. */
export const PUBLIC_COMPARE_DETAIL_CROSS_PRODUCT_LINE_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'compare-both-social-and-directory',
	'openquok-social-media-management',
	'openquok-directory-submission-tool',
	'try-free',
	'schedule-posts'
];

/** `/compare/openquok/{directory-service}` — directory submission service pairs. */
export const PUBLIC_COMPARE_DETAIL_DIRECTORY_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'try-free',
	'multi-workspace',
	'openquok-directory-submission-tool',
	'directory-launch-software-not-agency',
	'openquok-social-media-management',
	'compare-both-social-and-directory',
	'schedule-posts'
];

/** `/creators` hub. */
export const PUBLIC_CREATORS_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'agent-workspace',
	'schedule-posts',
	'try-free'
];

/** `/roadmap` hub. */
export const PUBLIC_ROADMAP_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'schedule-posts',
	'try-free',
	'agent-workspace'
];

/** `/playbooks` and `/building-blocks` hubs. */
export const PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'what-is-mcp',
	'schedule-posts',
	'agent-workspace'
];

/** `/social-media-posting-api` hub. */
export const PUBLIC_API_POSTING_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'oauth-app-counts',
	'schedule-posts',
	'try-free'
];

/** `/social-media-scheduling-api` hub. */
export const PUBLIC_API_SCHEDULING_HUB_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'schedule-posts',
	'repeated-posts',
	'try-free'
];

/** API marketing platform slugs (`/social-media-*-api/{slug}`) — OAuth networks. */
export const PUBLIC_API_PLATFORM_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'what-is-channel',
	'oauth-app-counts',
	'schedule-posts'
];

/** Self-connect API marketing slugs (app password, API key, extension) — omit OAuth-app-counts FAQ. */
export const PUBLIC_API_SELF_CONNECT_PLATFORM_FAQ_ITEM_IDS: readonly PublicFaqItemId[] = [
	'what-is-channel',
	'schedule-posts'
];

export function getPublicAgentsHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_AGENTS_HUB_FAQ_ITEM_IDS);
}

export function getPublicSocialAutopilotFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_SOCIAL_AUTOPILOT_FAQ_ITEM_IDS);
}

export function getPublicAgentHostFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_AGENT_HOST_FAQ_ITEM_IDS);
}

export function getPublicSelfHostingFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_SELF_HOSTING_FAQ_ITEM_IDS);
}

export function getPublicChannelsHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_CHANNELS_HUB_FAQ_ITEM_IDS);
}

export function getPublicToolsHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_TOOLS_HUB_FAQ_ITEM_IDS);
}

export function getPublicCompareHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_COMPARE_HUB_FAQ_ITEM_IDS);
}

export function getPublicAlternativesHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_ALTERNATIVES_HUB_FAQ_ITEM_IDS);
}

export function getPublicCreatorsHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_CREATORS_HUB_FAQ_ITEM_IDS);
}

export function getPublicRoadmapHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_ROADMAP_HUB_FAQ_ITEM_IDS);
}

export function getPublicListingsHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS);
}

export function getPublicApiPostingHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_API_POSTING_HUB_FAQ_ITEM_IDS);
}

export function getPublicApiSchedulingHubFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_API_SCHEDULING_HUB_FAQ_ITEM_IDS);
}

export function getPublicApiPlatformFaqItems(): PublicFaqItem[] {
	return resolvePublicFaqItemsByIds(PUBLIC_API_PLATFORM_FAQ_ITEM_IDS);
}

export type PublicFaqConfigItem = {
	question: string;
	answer: string;
};

export function getDefaultPublicFaqConfigItems(): PublicFaqConfigItem[] {
	return PUBLIC_FAQ_ITEMS.map(({ title, description }) => ({
		question: title,
		answer: description
	}));
}
