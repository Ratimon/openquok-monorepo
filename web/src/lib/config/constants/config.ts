import type { IconName } from '$data/icons';
import type { ModuleConfigSchema } from '$lib/config/constants/types';

import { icons } from '$data/icons';
import { getDefaultPublicFaqConfigItems } from '$lib/content/constants/faq';
import { PUBLIC_LANDING_COMPACT_TRIAL_CTA } from '$lib/content/constants/landing/hero-copy';
import { PUBLIC_CHANNELS_HUB_SECTION_IDS } from '$lib/content/constants/landing/breadcrumbs';
import { getRootPathPublicBlog } from '$lib/area-public/constants/getRootPathPublicBlog';
import { getRootPathPublicAgents } from '$lib/area-public/constants/getRootPathPublicAgents';
import { getRootPathPublicChannels } from '$lib/area-public/constants/getRootPathPublicChannels';
import { getRootPathPublicCompare } from '$lib/area-public/constants/getRootPathPublicCompare';
import {
	getRootPathPublicAlternatives,
	getRootPathPublicAlternativesCategories,
	getRootPathPublicAlternativesCategory
} from '$lib/area-public/constants/getRootPathPublicAlternatives';
import {
	getRootPathPublicDocs,
	getRootPathPublicDocsGettingStartedForDev,
	getRootPathPublicDocsInstallationDockerCompose
} from '$lib/area-public/constants/getRootPathPublicDocs';
import {
	getRootPathPublicBuildBacklinks,
	getRootPathPublicBuildBacklinksCategories,
	getRootPathPublicBuildBacklinksTags
} from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import {
	getRootPathPublicBuildingBlocksCategories,
	getRootPathPublicBuildingBlocksTags
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { getRootPathPublicCreators } from '$lib/area-public/constants/getRootPathPublicCreators';
import { getRootPathPublicPlaybooks } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import {
	getRootPathPublicPlaybooksCategories,
	getRootPathPublicPlaybooksTags
} from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { getRootPathPublicDirectorySubmissionTool } from '$lib/area-public/constants/getRootPathPublicDirectorySubmissionTool';
import { getRootPathPublicBrowserExtensionLanding } from '$lib/area-public/constants/getRootPathPublicBrowserExtensionLanding';
import { getRootPathPublicRoadmap } from '$lib/area-public/constants/getRootPathPublicRoadmap';
import { getRootPathPublicSelfHosting } from '$lib/area-public/constants/getRootPathPublicSelfHosting';
import { getRootPathPublicSocialAutopilotLanding } from '$lib/area-public/constants/getRootPathPublicSocialAutopilotLanding';
import {
	getRootPathSocialMediaPostingApi,
	getRootPathSocialMediaSchedulingApi
} from '$lib/area-public/constants/getRootPathPublicApiMarketing';
import {
	getRootPathPublicBestTimeToPost,
	getRootPathPublicHumanizer,
	getRootPathPublicPayloadWizard,
	getRootPathPublicSkillBuilder,
	getRootPathPublicPhotoEditor,
	getRootPathPublicTools
} from '$lib/area-public/constants/getRootPathPublicTools';
import {
	buildPublicFooterAutonomousAgentIntegrationLinks,
	buildPublicFooterBestTimeToPostLinks,
	buildPublicFooterHumanizerLinks,
	buildPublicFooterMcpIntegrationLinks,
	buildPublicFooterPhotoEditorLinks,
	buildPublicFooterPayloadWizardLinks,
	buildPublicFooterPostingApiPlatformLinks,
	buildPublicFooterSchedulingApiPlatformLinks,
	buildPublicFooterSelfHostSocialIntegrationLinks,
	buildPublicFooterSkillBuilderLinks,
	buildPublicFooterApisLinks,
	buildPublicFooterSupportedSocialChannelLinks,
	buildPublicFooterSupportedDirectoryChannelLinks
} from '$lib/config/utils/buildPublicFooterLinks';
import { docsTabHref } from '$lib/docs/navigation';
import { preloadDocsRegistry } from '$lib/docs/content';
import { getApiBaseUrl } from '$lib/config/constants/apiBaseUrl';
import {
	getRootPathAnalytics,
	getRootPathCalendar,
	getRootPathMedia,
	getRootPathPlugs,
	getRootPathProducts,
	getRootPathSavedHub,
	getRootPathTemplates
} from '$lib/area-protected/getRootPathProtectedArea';
import { route } from '$lib/utils/path';
import type { PublicFooterLinksMap } from '$lib/config/utils/buildPublicFooterLinks';

const publicBlogPath = route(getRootPathPublicBlog());
const publicAgentsPath = route(getRootPathPublicAgents());
const publicChannelsPath = route(getRootPathPublicChannels());
const publicChannelsSocialHubHref = `${publicChannelsPath}#${PUBLIC_CHANNELS_HUB_SECTION_IDS.socialMediaPlatforms}`;
const publicChannelsDirectoryHubHref = `${publicChannelsPath}#${PUBLIC_CHANNELS_HUB_SECTION_IDS.directoryLaunchPlatforms}`;
const publicComparePath = route(getRootPathPublicCompare());
const publicAlternativesPath = route(getRootPathPublicAlternatives());
const publicAlternativesCategoriesPath = route(getRootPathPublicAlternativesCategories());
const publicAlternativesSocialSchedulerCategoryPath = route(
	getRootPathPublicAlternativesCategory('social-scheduler')
);
const publicAlternativesDirectorySubmissionCategoryPath = route(
	getRootPathPublicAlternativesCategory('directory-submission')
);
const publicPlaybooksPath = route(getRootPathPublicPlaybooks());
const publicPlaybooksCategoriesPath = route(getRootPathPublicPlaybooksCategories());
const publicPlaybooksTagsPath = route(getRootPathPublicPlaybooksTags());
const publicBuildBacklinksPath = route(getRootPathPublicBuildBacklinks());
const publicBuildBacklinksCategoriesPath = route(getRootPathPublicBuildBacklinksCategories());
const publicBuildBacklinksTagsPath = route(getRootPathPublicBuildBacklinksTags());
const publicBuildingBlocksPath = route(getRootPathPublicBuildingBlocks());
const publicBuildingBlocksCategoriesPath = route(getRootPathPublicBuildingBlocksCategories());
const publicBuildingBlocksTagsPath = route(getRootPathPublicBuildingBlocksTags());
const publicCreatorsPath = route(getRootPathPublicCreators());
const publicDocsPath = route(getRootPathPublicDocs());
const publicDocsGettingStartedForDevPath = route(getRootPathPublicDocsGettingStartedForDev());
const publicDocsInstallationDockerComposePath = route(getRootPathPublicDocsInstallationDockerCompose());
const publicDocsCloudPath = route(`${getRootPathPublicDocs()}/cloud`);
const publicDocsBillingPath = route(`${getRootPathPublicDocs()}/billing`);
const publicDocsGettingStartedPath = route(`${getRootPathPublicDocs()}/getting-started`);
const publicDocsGettingStartedForMcpPath = route(`${getRootPathPublicDocs()}/getting-started-for-mcp`);
const publicDocsGettingStartedForCliPath = route(`${getRootPathPublicDocs()}/getting-started-for-cli`);
const publicGettingStartedForPublicApiDocsPath = route(
	`${getRootPathPublicDocs()}/getting-started-for-public-api`
);
const publicDocsContributingPath = route(docsTabHref('contributing'));
const publicToolsPath = route(getRootPathPublicTools());
const publicSkillBuilderPath = route(getRootPathPublicSkillBuilder());
const publicPhotoEditorPath = route(getRootPathPublicPhotoEditor());
const publicHumanizerPath = route(getRootPathPublicHumanizer());
const publicBestTimeToPostPath = route(getRootPathPublicBestTimeToPost());
const publicPayloadWizardPath = route(getRootPathPublicPayloadWizard());
const publicRoadmapPath = route(getRootPathPublicRoadmap());
const publicSelfHostingPath = route(getRootPathPublicSelfHosting());
const publicDirectorySubmissionToolPath = route(getRootPathPublicDirectorySubmissionTool());
const publicBrowserExtensionLandingPath = route(getRootPathPublicBrowserExtensionLanding());
const publicSocialAutopilotLandingPath = route(getRootPathPublicSocialAutopilotLanding());
const publicSocialMediaPostingApiPath = route(getRootPathSocialMediaPostingApi());
const publicSocialMediaSchedulingApiPath = route(getRootPathSocialMediaSchedulingApi());

const publicFooterSkillBuilderLinks = buildPublicFooterSkillBuilderLinks(publicSkillBuilderPath);
const publicFooterPhotoEditorLinks = buildPublicFooterPhotoEditorLinks(publicPhotoEditorPath);
const publicFooterHumanizerLinks = buildPublicFooterHumanizerLinks(publicHumanizerPath);
const publicFooterBestTimeToPostLinks = buildPublicFooterBestTimeToPostLinks(publicBestTimeToPostPath);
const publicFooterAutonomousAgentIntegrationLinks =
	buildPublicFooterAutonomousAgentIntegrationLinks(publicAgentsPath);
const publicFooterMcpIntegrationLinks = buildPublicFooterMcpIntegrationLinks(publicAgentsPath);
const publicFooterSupportedSocialChannelLinks =
	buildPublicFooterSupportedSocialChannelLinks(publicChannelsPath);
const publicFooterSupportedDirectoryChannelLinks =
	buildPublicFooterSupportedDirectoryChannelLinks(publicChannelsPath);
const publicFooterApisLinks = buildPublicFooterApisLinks(
	publicSocialMediaPostingApiPath,
	publicSocialMediaSchedulingApiPath
);
const publicFooterPostingApiPlatformLinks = buildPublicFooterPostingApiPlatformLinks(
	publicSocialMediaPostingApiPath
);
const publicFooterSchedulingApiPlatformLinks = buildPublicFooterSchedulingApiPlatformLinks(
	publicSocialMediaSchedulingApiPath
);
const publicFooterPayloadWizardLinks = buildPublicFooterPayloadWizardLinks(publicPayloadWizardPath);

const appName = 'OpenQuok';
const appTitle = 'OpenQuok | Agentic Social Media Scheduler & Directory Launches';
const appDescription =
	'Agentic social media scheduler for teams and AI agents. Draft and schedule via MCP, CLI, and API; approve every post on one calendar before publish. Open source, self-host or cloud, 7-day trial. Directory launch with extension autofill.';
const appKeywords =
	'social media scheduler, agentic social media scheduler, schedule social media posts, social media scheduling tool, open source social media scheduler, self-hosted social media scheduler, social media management, content calendar, kanban review, content approval, MCP social media, Postiz alternative, OpenQuok';

export const CONFIG_SCHEMA_BACKEND: ModuleConfigSchema = {
	API_BASE_URL: {
		description: 'The base URL for all backend API requests.',
		type: 'string',
		default: getApiBaseUrl(),
		inputType: 'input'
	}
};

export const CONFIG_SCHEMA_COMPANY: ModuleConfigSchema = {
	NAME: {
		description: "Company's trading name.",
		type: 'string',
		default: appName,
		inputType: 'input',
		maxInputLength: 60
	},
	URL: {
		description: 'Primary website URL.',
		type: 'string',
		default: 'https://openquok.com',
		inputType: 'input'
	},
	FOUNDING_YEAR: {
		description: 'Year the company was established.',
		type: 'string',
		default: new Date().getFullYear().toString(),
		inputType: 'input'
	},
	LEGAL_NAME: {
		description: "Company's legal name (all-caps brand: OPENQUOK).",
		type: 'string',
		default: 'OPENQUOK',
		inputType: 'input',
		maxInputLength: 120
	},
	VAT_ID: {
		description: 'VAT / tax identifier.',
		type: 'string',
		default: '',
		inputType: 'input',
		maxInputLength: 64
	},
	COMPANY_ADDRESS: {
		description: 'Registered company address.',
		type: 'string',
		default: '',
		inputType: 'textarea',
		maxInputLength: 240
	},
	SUPPORT_EMAIL: {
		description: 'Support contact email (used by legal pages).',
		type: 'string',
		default: 'admin@openquok.com',
		inputType: 'input',
		maxInputLength: 160
	},
	SUPPORT_PHONE: {
		description: 'Support contact phone.',
		type: 'string',
		default: '',
		inputType: 'input',
		maxInputLength: 40
	},
	RESPONSIBLE_PERSON: {
		description:
			'Name of the person legally responsible for site content (used by legal pages).',
		type: 'string',
		default: '',
		inputType: 'input',
		maxInputLength: 120
	}
};


export const CONFIG_SCHEMA_MARKETING: ModuleConfigSchema = {
	META_TITLE: {
		description: 'Default meta title.',
		type: 'string',
		default: appTitle,
		inputType: 'input'
	},
	META_DESCRIPTION: {
		description: 'Default meta description.',
		type: 'string',
		default: appDescription,
		inputType: 'textarea'
	},
	META_KEYWORDS: {
		description: 'Meta keywords, comma-separated.',
		type: 'string',
		default: appKeywords,
		inputType: 'input'
	},
	SOCIAL_LINKS_X: {
		description: 'X (Twitter) profile URL.',
		type: 'string',
		default: 'https://x.com/openquok',
		inputType: 'input'
	},
	SOCIAL_LINKS_FACEBOOK: {
		description: 'Facebook page URL.',
		type: 'string',
		default: 'https://www.facebook.com/profile.php?id=61591368794883',
		inputType: 'input'
	},
	SOCIAL_LINKS_INSTAGRAM: {
		description: 'Instagram profile URL.',
		type: 'string',
		default: 'https://www.instagram.com/openquok',
		inputType: 'input'
	},
	SOCIAL_LINKS_YOUTUBE: {
		description: 'YouTube channel URL.',
		type: 'string',
		default: '',
		inputType: 'input'
	},
	SOCIAL_LINKS_LINKEDIN: {
		description: 'LinkedIn profile or company page URL.',
		type: 'string',
		default: 'https://www.linkedin.com/company/openquok',
		inputType: 'input'
	},
	SOCIAL_LINKS_DISCORD: {
		description: 'Discord community invite URL for support and updates.',
		type: 'string',
		default: 'https://discord.com/invite/xBfTzZr63W',
		inputType: 'input'
	},
	SOCIAL_LINKS_BLUESKY: {
		description: 'Bluesky profile URL.',
		type: 'string',
		default: 'https://bsky.app/profile/openquok.bsky.social',
		inputType: 'input'
	}
};

/** Marketing config keys for public social profile URLs (`CONFIG_SCHEMA_MARKETING`). */
export type SocialLinkChannelId =
	| 'SOCIAL_LINKS_FACEBOOK'
	| 'SOCIAL_LINKS_X'
	| 'SOCIAL_LINKS_INSTAGRAM'
	| 'SOCIAL_LINKS_LINKEDIN'
	| 'SOCIAL_LINKS_YOUTUBE'
	| 'SOCIAL_LINKS_DISCORD'
	| 'SOCIAL_LINKS_BLUESKY';

export type SocialProfileLink = {
	CHANNEL_ID: SocialLinkChannelId;
	CHANNEL_NAME: string;
	Icon: IconName;
	/** When false, omitted from footer follow bar (still eligible for schema `sameAs` if configured). */
	showInFollowBar?: boolean;
};

/**
 * Social profile channel metadata (icons / labels). Profile URLs live only in
 * {@link CONFIG_SCHEMA_MARKETING} `SOCIAL_LINKS_*` defaults — use {@link getSocialProfileHref}.
 */
export const SOCIAL_PROFILE_LINKS: readonly SocialProfileLink[] = [
	{
		CHANNEL_ID: 'SOCIAL_LINKS_FACEBOOK',
		CHANNEL_NAME: 'Facebook',
		Icon: icons.Facebook.name
	},
	{
		CHANNEL_ID: 'SOCIAL_LINKS_X',
		CHANNEL_NAME: 'X',
		Icon: icons.X.name
	},
	{
		CHANNEL_ID: 'SOCIAL_LINKS_INSTAGRAM',
		CHANNEL_NAME: 'Instagram',
		Icon: icons.Instagram.name
	},
	{
		CHANNEL_ID: 'SOCIAL_LINKS_LINKEDIN',
		CHANNEL_NAME: 'LinkedIn',
		Icon: icons.LinkedIn.name
	},
	{
		CHANNEL_ID: 'SOCIAL_LINKS_BLUESKY',
		CHANNEL_NAME: 'Bluesky',
		Icon: icons.Bluesky.name
	},
	{
		CHANNEL_ID: 'SOCIAL_LINKS_YOUTUBE',
		CHANNEL_NAME: 'YouTube',
		Icon: icons.YouTube.name,
		showInFollowBar: false
	},
	{
		CHANNEL_ID: 'SOCIAL_LINKS_DISCORD',
		CHANNEL_NAME: 'Discord',
		Icon: icons.Discord.name
	}
];

export const SOCIAL_FOLLOW_BAR_LINKS = SOCIAL_PROFILE_LINKS.filter(
	(link) => link.showInFollowBar !== false
);

/** Resolve a social profile URL: non-empty `marketing_information` overrides git schema defaults. */
export function resolveSocialProfileHref(
	channelId: SocialLinkChannelId,
	marketingConfig?: Record<string, string> | null
): string {
	const runtime = marketingConfig?.[channelId];
	if (typeof runtime === 'string' && runtime.trim()) {
		return runtime.trim();
	}
	const raw = CONFIG_SCHEMA_MARKETING[channelId]?.default;
	return typeof raw === 'string' ? raw.trim() : '';
}

/** Git defaults only — use {@link resolveSocialProfileHref} with layout `marketingInformationPm.config` in UI. */
export function getSocialProfileHref(channelId: SocialLinkChannelId): string {
	return resolveSocialProfileHref(channelId);
}

/** Non-empty profile URLs for schema.org Organization `sameAs`. */
export function resolveSocialSameAsUrls(
	marketingConfig?: Record<string, string> | null
): string[] {
	const urls: string[] = [];
	for (const link of SOCIAL_PROFILE_LINKS) {
		const href = resolveSocialProfileHref(link.CHANNEL_ID, marketingConfig);
		if (href) urls.push(href);
	}
	return urls;
}

/**
 * Bump when landing page section keys or layout change.
 * Drives config-manager drift warnings (`LANDING_PAGE_CONFIG_REVISION` in stored config).
 */
export const LANDING_PAGE_CONFIG_REVISION = '2026-09-29-team-feature-insert';

// Landing page (public home) content defaults
export const CONFIG_SCHEMA_LANDING_PAGE: ModuleConfigSchema = {
	HERO_TITLE: {
		description: 'The primary headline displayed in the hero section of your landing page',
		type: 'string',
		default: 'Save hours\nSchedule social media\nat scale',
		inputType: 'textarea',
		maxInputLength: 90
	},
	HERO_SLOGAN: {
		description: 'The secondary text or tagline shown below the hero title',
		type: 'string',
		default:
			'Social scheduling and backlink lists at scale. AI agents handle volume. You handle quality — review your posts before anything goes live. Grok Bot, OpenClaw, Hermes, Cursor, Claude. CLI, MCP, API.',
		inputType: 'textarea',
		maxInputLength: 220
	},
	ACTIVE_TOP_BANNER: {
		description: 'Enable or disable the top banner display on the landing page',
		type: 'boolean',
		default: false,
		inputType: 'switch'
	},
	DEMO_SUBTITLE: {
		description: 'Tag above the product demo video section',
		type: 'string',
		default: 'How it works',
		inputType: 'input',
		maxInputLength: 60
	},
	DEMO_TITLE: {
		description:
			'Headline for the product demo video section (comma separates accent phrase; "in action" is highlighted)',
		type: 'string',
		default: 'See OpenQuok, in action',
		inputType: 'input',
		maxInputLength: 100
	},
	DEMO_DESCRIPTION: {
		description: 'Support copy for the product demo video section',
		type: 'string',
		default:
			'Watch how teams schedule social media posts, review AI drafts on a kanban board, and publish across channels from one workspace.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	DEMO_YOUTUBE_VIDEO_ID: {
		description: 'YouTube video ID for the landing page product demo (not the full URL)',
		type: 'string',
		default: 'iKNimZ9FBu8',
		inputType: 'input',
		maxInputLength: 20
	},
	DEMO_YOUTUBE_UPLOAD_DATE: {
		description:
			'ISO 8601 upload/publish date for the demo video (JSON-LD VideoObject.uploadDate; required for Google rich results)',
		type: 'string',
		default: '2026-06-02T17:25:12-07:00',
		inputType: 'input',
		maxInputLength: 40
	},
	DEMO_THUMBNAIL_ALT: {
		description: 'Alt text for the demo video thumbnail image',
		type: 'string',
		default: 'OpenQuok demo video',
		inputType: 'input',
		maxInputLength: 120
	},
	AUDIENCE_SUBTITLE: {
		description: 'Tag above the audience pillars card section',
		type: 'string',
		default: 'Why OpenQuok',
		inputType: 'input',
		maxInputLength: 60
	},
	AUDIENCE_TITLE: {
		description:
			'Headline for the audience pillars card section (comma separates accent phrase)',
		type: 'string',
		default: 'Who is OpenQuok for?',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_1_SUBTITLE: {
		description: 'Tag above the first secondary hero section',
		type: 'string',
		default: 'Multi Agent Workspaces',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_1_TITLE: {
		description: 'Headline for the first secondary hero section (comma separates accent phrase)',
		type: 'string',
		default: 'Connect once, automate social platforms, via chat, minimal hallucinations',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_1_DESCRIPTION: {
		description: 'Support copy for the first secondary hero section',
		type: 'string',
		default:
			'Give each brand, client, or agent its own workspace with isolated channels. Reach your agents from Telegram or other chat apps (ChatGPT, Claude, Openclaw, etc.), then run dozens of social channels without one shared context — or your AI mixing up workflows.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_2_SUBTITLE: {
		description: 'Tag above the second secondary hero section',
		type: 'string',
		default: 'Workspaces, roles, and invites',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_2_TITLE: {
		description: 'Headline for the second secondary hero section (use line breaks, not commas, between phrases)',
		type: 'string',
		default: 'Invite by email\nassign Member\nmanage seats by Admin',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_2_DESCRIPTION: {
		description: 'Support copy for the second secondary hero section',
		type: 'string',
		default:
			'Invite teammates by email and assign Member. Each workspace keeps its own channels, posts, and seats.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_3_SUBTITLE: {
		description: 'Tag above the third secondary hero section',
		type: 'string',
		default: 'Global vs Per-network modes',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_3_TITLE: {
		description: 'Headline for the third secondary hero section (comma separates accent phrase)',
		type: 'string',
		default: 'One draft, then craft with per-platform settings, quickly',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_3_DESCRIPTION: {
		description: 'Support copy for the third secondary hero section',
		type: 'string',
		default:
			'Write once in global mode, then customize any connected account — Facebook link previews, Threads replies, Instagram post types, and more — without losing your shared copy.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_4_SUBTITLE: {
		description: 'Tag above the fourth secondary hero section',
		type: 'string',
		default: 'Cross-account & Internal & Global plugs',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_4_TITLE: {
		description: 'Headline for the fourth secondary hero section (comma separates accent phrase)',
		type: 'string',
		default:
			'Widen reach on Threads, X, and LinkedIn, comment or repost with plugs, after publish',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_4_DESCRIPTION: {
		description: 'Support copy for the fourth secondary hero section',
		type: 'string',
		default:
			'Internal plugs run after your main post goes live — separate from same-account follow-up replies in the composer. On Threads, another profile can comment; on X, another profile can repost; on LinkedIn, another profile can comment or reshare.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_5_SUBTITLE: {
		description: 'Tag above the fifth secondary hero section',
		type: 'string',
		default: 'Calendar + smart filters',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_5_TITLE: {
		description: 'Headline for the fifth secondary hero section (comma separates accent phrase)',
		type: 'string',
		default: 'Plan weeks ahead, find any post effortlessly',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_5_DESCRIPTION: {
		description: 'Support copy for the fifth secondary hero section',
		type: 'string',
		default:
			'Day, week, month, and list views plus filters by platform, channel group, or colored tags. Switch to list for deep history or far-out dates, then schedule ahead without scrolling an endless AI queue.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_6_SUBTITLE: {
		description: 'Tag above the sixth secondary hero section',
		type: 'string',
		default: 'Kanban + smart filters',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_6_TITLE: {
		description: 'Headline for the sixth secondary hero section (comma separates accent phrase)',
		type: 'string',
		default: 'Review every AI draft, before it goes live',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_6_DESCRIPTION: {
		description: 'Support copy for the sixth secondary hero section',
		type: 'string',
		default:
			'Move/Drag draft cards to schedule or publish, filter by tag, channel group, platform, agent source, or review to-do. Approve quality at scale instead of trusting autopilot.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_7_SUBTITLE: {
		description: 'Tag above the seventh secondary hero section',
		type: 'string',
		default: 'File manager',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_7_TITLE: {
		description: 'Headline for the seventh secondary hero section (comma separates accent phrase)',
		type: 'string',
		default: 'Organize media, keep assets separated, find footages efficiently',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_7_DESCRIPTION: {
		description: 'Support copy for the seventh secondary hero section',
		type: 'string',
		default:
			'Create, rename, and manage files in each agent workspace cloud storage. Keep client assets, B-roll, and uploads separated so posting stays fast when you run many accounts.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_8_SUBTITLE: {
		description: 'Tag above the eighth secondary hero section',
		type: 'string',
		default: 'Built-in analytics',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_8_TITLE: {
		description: 'Headline for the eighth secondary hero section (comma separates accent phrase)',
		type: 'string',
		default: 'Track engagement, see winners, and adapt correctly',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_8_DESCRIPTION: {
		description: 'Support copy for the eighth secondary hero section',
		type: 'string',
		default:
			'Track impressions, likes, comments, shares, and engagement in one place. Compare performance by platform and channel, and improve the posts you approved.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FEATURE_9_SUBTITLE: {
		description: 'Tag above the ninth secondary hero section',
		type: 'string',
		default: 'Scale what works',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURE_9_TITLE: {
		description: 'Headline for the ninth secondary hero section (comma separates accent phrase)',
		type: 'string',
		default:
			'when a format hits, scale by adding workspaces and parallel sessions',
		inputType: 'input',
		maxInputLength: 100
	},
	FEATURE_9_DESCRIPTION: {
		description: 'Support copy for the ninth secondary hero section',
		type: 'string',
		default:
			'Spot a winner in analytics, then clone more dedicated workspaces for the next brand while parallel sessions queue the next wave and track performance — channels, and agent context stay isolated as you scale.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	LANDING_PAGE_CONFIG_REVISION: {
		description:
			'Schema revision for this landing page config. After a deploy changes landing sections, set this to the latest repository value and save (or use Load code defaults).',
		type: 'string',
		default: LANDING_PAGE_CONFIG_REVISION,
		inputType: 'input',
		maxInputLength: 40
	},
	FEATURES_GRID_SUBTITLE: {
		description: 'Tag above the home landing icon grid headline',
		type: 'string',
		default: 'Supported Channels',
		inputType: 'input',
		maxInputLength: 60
	},
	FEATURES_GRID_TITLE: {
		description:
			'Headline for the home landing icon grid (social + directory; accent words like "channels" and "directory" highlight)',
		type: 'string',
		default: 'Social and directory channels',
		inputType: 'input',
		maxInputLength: 120
	},
	FEATURES_GRID_DESCRIPTION: {
		description: 'Support copy below the home landing icon grid headline',
		type: 'string',
		default:
			'Connect social networks for scheduling and reuse one business profile when you launch on startup directories — one workspace, you approve every publish and submit.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	PRICING_SUBTITLE: {
		description: 'Tag above the landing pricing tabs section',
		type: 'string',
		default: 'Pricings',
		inputType: 'input',
		maxInputLength: 60
	},
	PRICING_TITLE: {
		description:
			'Headline for the landing pricing tabs section (comma separates accent phrase; words like "plan" can be highlighted)',
		type: 'string',
		default: 'Find your perfect plan',
		inputType: 'input',
		maxInputLength: 100
	},
	PRICING_DESCRIPTION: {
		description: 'Support copy for the landing pricing tabs section',
		type: 'string',
		default:
			'Transparent pricing for our social media scheduling tool. No hidden fees — cancel anytime. Start with a 7-day free trial.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	FAQ_SUBTITLE: {
		description: 'Tag above the landing FAQ section',
		type: 'string',
		default: 'FAQs',
		inputType: 'input',
		maxInputLength: 60
	},
	FAQ_TITLE: {
		description:
			'Headline for the landing FAQ section (comma separates accent phrase; words like "questions" can be highlighted)',
		type: 'string',
		default: 'Frequently asked questions',
		inputType: 'input',
		maxInputLength: 100
	},
	FAQ_DESCRIPTION: {
		description:
			'Support copy for the landing FAQ section. Q&A items and answer links are edited under Public FAQ, not here.',
		type: 'string',
		default: 'Common questions and answers. Contact us if you need more help.',
		inputType: 'textarea',
		maxInputLength: 300
	},
};

/** Public FAQ section copy (pricing page and deep links). */
export const CONFIG_SCHEMA_PUBLIC_FAQ: ModuleConfigSchema = {
	SUBTITLE: {
		description: 'Tag above the public FAQ section',
		type: 'string',
		default: 'FAQs',
		inputType: 'input',
		maxInputLength: 60
	},
	TITLE: {
		description:
			'Headline for the public FAQ section (comma separates accent phrase; words like "questions" can be highlighted)',
		type: 'string',
		default: 'Frequently asked, questions',
		inputType: 'input',
		maxInputLength: 100
	},
	DESCRIPTION: {
		description: 'Support copy for the public FAQ section',
		type: 'string',
		default: 'Common questions and answers. Contact us if you need more help.',
		inputType: 'textarea',
		maxInputLength: 300
	},
	ITEMS: {
		description:
			'Questions and answers on landing and pricing. Answers support HTML: Visual → link or paste <a href="/docs/…">. Use root-relative paths (/docs, /blog, /pricing, /channels, /agents, /compare) or first-party GitHub. JSON-LD stores answers as plain text.',
		type: 'object',
		default: getDefaultPublicFaqConfigItems(),
		inputType: 'faq'
	}
};

export const LISTING_IMAGES_BUCKET = 'listing_images' as const;

/** Public CTA banner copy (agents, channels, blog). */
export const PUBLIC_BANNER_CTA_TEXT = PUBLIC_LANDING_COMPACT_TRIAL_CTA;

export const CENTERED_DARK_CTA_BANNER_TITLE = 'Start free. Publish with confidence.';
export const CENTERED_DARK_CTA_BANNER_DESCRIPTION =
	'Connect your agent, review every draft, and schedule posts across channels before anything goes live.';

export const ACCENT_SPLIT_CTA_BANNER_TITLE = 'Connect your agent today';

export function accentSplitCtaBannerDescription(agentLabel: string): string {
	return `Install openquok-core on ${agentLabel}, draft from chat, and move every post through your OpenQuok calendar or kanban before it publishes.`;
}

/** Top accent banner on hub detail pages — links to the page setup guide. */
export const PUBLIC_DOCS_BANNER_CTA_TEXT = 'View setup guide';

/** Accent banner CTA when the destination is self-host Docker Compose docs. */
export const PUBLIC_SELF_HOST_BANNER_CTA_TEXT = 'Self-host OpenQuok for free';

export function accentSplitDocsCtaBannerTitle(label: string): string {
	return `Read the ${label} setup guide`;
}

export function accentSplitDocsCtaBannerDescription(label: string): string {
	return `Step-by-step self-host setup for connecting OpenQuok to ${label} — install commands, auth patterns, and configuration snippets.`;
}

const PUBLIC_SELF_HOST_DOCS_BANNER = {
	docsPath: publicDocsInstallationDockerComposePath,
	title: PUBLIC_SELF_HOST_BANNER_CTA_TEXT,
	description:
		'Run your own instance on your machine or cloud — the free path when you want full control without a paid workspace.',
	ctaText: PUBLIC_DOCS_BANNER_CTA_TEXT
} as const;

const PUBLIC_CLOUD_BILLING_DOCS_BANNER = {
	docsPath: publicDocsBillingPath,
	title: 'Cloud billing guide',
	description:
		'Stripe subscriptions, plan limits, downgrades, promotion codes, and refunds for OpenQuok Cloud workspaces.',
	ctaText: 'View billing docs'
} as const;

const PUBLIC_CLOUD_OVERVIEW_DOCS_BANNER = {
	docsPath: publicDocsCloudPath,
	title: 'OpenQuok Cloud vs self-host',
	description:
		'How hosted plans, trials, and billing differ from running Docker Compose or your own production stack.',
	ctaText: PUBLIC_DOCS_BANNER_CTA_TEXT
} as const;

/** Top accent banner on public hub index pages — links to the section overview doc. */
export const PUBLIC_HUB_DOCS_BANNERS = {
	agents: {
		docsPath: '/docs/agent-setup-guides',
		title: 'Browse agent setup guides',
		description:
			'Platform-specific guides for OpenClaw, Hermes, Grok Bot, ThinkRail, Cursor, Claude Code, and other agent hosts and MCP clients.',
		ctaText: PUBLIC_DOCS_BANNER_CTA_TEXT
	},
	channels: {
		docsPath: '/docs/social-integration',
		title: 'Browse channel setup guides',
		description:
			'OAuth, env vars, and dashboard settings for Threads, Facebook, Instagram, and other social channels.',
		ctaText: PUBLIC_DOCS_BANNER_CTA_TEXT
	},
	buildingBlocks: {
		docsPath: '/docs/publish-listings/publish-your-listing',
		title: 'Publish your own building block',
		description:
			'Share a skill or MCP server on the catalog — sign in, set a username, and submit from your account.',
		ctaText: 'View publish guide'
	},
	playbooks: {
		docsPath: '/docs/saved',
		title: 'Saved in your account',
		description:
			'Explore the public catalog, bookmark favorites, compose stacks in Skill Builder, and manage drafts from Account → Saved.',
		ctaText: PUBLIC_DOCS_BANNER_CTA_TEXT
	},
	creators: {
		docsPath: '/docs/saved/my-library',
		title: 'Manage your catalog listings',
		description:
			'Track drafts and published playbooks and building blocks, then submit for review from Account → Saved.',
		ctaText: 'View Saved guide'
	},
	compare: PUBLIC_SELF_HOST_DOCS_BANNER,
	alternatives: PUBLIC_SELF_HOST_DOCS_BANNER,
	pricing: PUBLIC_CLOUD_BILLING_DOCS_BANNER,
	selfHosting: PUBLIC_CLOUD_OVERVIEW_DOCS_BANNER,
	tools: PUBLIC_SELF_HOST_DOCS_BANNER,
	gettingStarted: {
		docsPath: publicDocsGettingStartedPath,
		title: 'Read the OpenQuok guide',
		description:
			'Connect channels, create posts, and use the calendar — step-by-step product docs.',
		ctaText: PUBLIC_DOCS_BANNER_CTA_TEXT
	},
	landing: {
		docsPath: '/docs/getting-started-for-cli',
		title: 'Get started with the OpenQuok CLI',
		description:
			'Install openquok-core, authenticate, and schedule your first post from any agent workspace.',
		ctaText: PUBLIC_DOCS_BANNER_CTA_TEXT
	},
	skillBuilder: {
		docsPath: '/docs/getting-started-for-cli',
		title: 'Read the OpenQuok CLI guide',
		description:
			'Install commands, auth patterns, and workflow recipes to export from Skill Builder into your agent.',
		ctaText: 'View CLI guide'
	}
} as const;

/** Compact CTA banner on documentation article pages. */
export const DOCS_PAGE_CTA_BANNER_TITLE = 'Connect your agent today';

export const DOCS_PAGE_CTA_BANNER_DESCRIPTION =
	'Draft from chat, review in your calendar, and publish only what you approve.';

/** Default landing_page copy (git-managed via CONFIG_SCHEMA_LANDING_PAGE). */
export function getLandingPageConfigDefaults(): Record<string, string> {
	return Object.fromEntries(
		Object.entries(CONFIG_SCHEMA_LANDING_PAGE).map(([key, field]) => [
			key,
			String(field.default)
		])
	);
}

/** Default company_information values (git-managed; no runtime API on public routes). */
export function getCompanyConfigDefaults(): Record<string, string> {
	return Object.fromEntries(
		Object.entries(CONFIG_SCHEMA_COMPANY).map(([key, field]) => [
			key,
			field.default != null ? String(field.default) : ''
		])
	);
}

/** Default marketing_information values (merged with public API in root layout SSR). */
export function getMarketingConfigDefaults(): Record<string, string> {
	return Object.fromEntries(
		Object.entries(CONFIG_SCHEMA_MARKETING).map(([key, field]) => [
			key,
			field.default != null ? String(field.default) : ''
		])
	);
}

/** Default public_faq module string values (SSR fallback and client-side). */
export function getPublicFaqConfigDefaults(): Record<string, string> {
	return Object.fromEntries(
		Object.entries(CONFIG_SCHEMA_PUBLIC_FAQ)
			.filter(([, field]) => field.inputType !== 'faq')
			.map(([key, field]) => [key, String(field.default)])
	);
}

export type NavOptions = 'tab' | 'scroll' | 'menu' | 'channels' | 'agents' | 'opportunities';

/** Anchor id on the desktop Opportunities navbar trigger (landing See All scroll target). */
export const PUBLIC_NAVBAR_OPPORTUNITIES_ANCHOR_ID = 'public-navbar-opportunities';

export const OPEN_PUBLIC_OPPORTUNITIES_NAV_EVENT = 'open-public-opportunities-nav';

export type PublicOpportunitiesNavTab = 'backlinks' | 'playbook' | 'building-blocks';

export interface DropdownLink {
	href: string;
	title: string;
}

export interface Link {
	pathname: string;
	title: string;
	navType: NavOptions;
	dropdownItems?: DropdownLink[];
	preload?: 'hover' | 'tap' | 'off' | 'intent';
}

// onfigure: header
export const PUBLIC_NAVBAR_LINKS: Link[] = [
	{ pathname: publicAgentsPath, title: 'Agents', navType: 'agents' },
	{ pathname: publicChannelsPath, title: 'Channels', navType: 'channels' },
	{ pathname: publicBuildBacklinksPath, title: 'Opportunities', navType: 'opportunities' },
	{ pathname: publicDocsPath, title: 'Docs', navType: 'tab' },
	{ pathname: publicBlogPath, title: 'Blog', navType: 'tab' },
	{ pathname: '/pricing', title: 'Pricing', navType: 'tab' }
];

export const PUBLIC_NAVBAR_MOBILE_LINKS: Link[] = [...PUBLIC_NAVBAR_LINKS];

/** Segment under {@link getRootPathAccount}; empty string is the account home route. */
export type AccountMainSidebarLinkConfig = {
	segment: string;
	title: string;
	iconName: IconName;
};

/** Protected app main sidebar (My Dashboard, Calendar, …) — map segments to `route()` in account layout. */
export const ACCOUNT_MAIN_SIDEBAR_LINKS: AccountMainSidebarLinkConfig[] = [
	{ segment: '', title: 'My Dashboard', iconName: icons.House.name },
	{ segment: getRootPathProducts(), title: 'Products', iconName: icons.Rocket.name },
	{ segment: getRootPathCalendar(), title: 'Calendar', iconName: icons.CalendarClock.name },
	{ segment: getRootPathTemplates(), title: 'Templates', iconName: icons.LayoutTemplate.name },
	{ segment: getRootPathSavedHub(), title: 'Saved', iconName: icons.Bookmark.name },
	{ segment: getRootPathPlugs(), title: 'Auto Plugs', iconName: icons.Sparkles.name },
	{ segment: getRootPathAnalytics(), title: 'Analytics', iconName: icons.ChartBar.name },
	{ segment: getRootPathMedia(), title: 'Media', iconName: icons.Image.name }
];


export const PUBLIC_FOOTER_LINKS_STATIC: PublicFooterLinksMap = {
	Company: [
		{ label: 'About Us', href: '/about' },
		{ label: 'Roadmap', href: publicRoadmapPath },
		{ label: 'Pricing', href: '/pricing' },
		{
			label: 'Discord',
			href: getSocialProfileHref('SOCIAL_LINKS_DISCORD')
		},
		{ label: 'Blog', href: publicBlogPath },
		{ label: 'Blog Topics', href: '/blog/topic' },
		{ label: 'Blog Authors', href: '/blog/author' },
		{ label: 'Sitemap', href: '/sitemap.xml' }
	],
	Features: [
		{ label: 'Directory submission tool', href: publicDirectorySubmissionToolPath },
		{ label: 'Social media management', href: publicSocialAutopilotLandingPath },
		{ label: 'Browser extension', href: publicBrowserExtensionLandingPath },
		{ label: 'Self-hosted', href: publicSelfHostingPath },
		{ label: 'All Social Channels', href: publicChannelsSocialHubHref },
		{ label: 'All Directory Channels', href: publicChannelsDirectoryHubHref },
		{ label: 'All Agent Integrations', href: publicAgentsPath },
	],
	Resources: [
		{ label: 'General Docs', href: publicDocsPath },
		{ label: 'Developer Docs', href: publicDocsGettingStartedForDevPath },
		{ label: 'Contribute', href: publicDocsContributingPath },
		{ label: 'MCP Getting Started', href: publicDocsGettingStartedForMcpPath },
		{ label: 'CLI Getting Started', href: publicDocsGettingStartedForCliPath },
		{ label: 'Public API', href: publicGettingStartedForPublicApiDocsPath },
	],
	Legal: [
		{ label: 'Terms', href: '/terms' },
		{ label: 'Privacy', href: '/privacy-policy' },
		{ label: 'Cookies', href: '/cookie-policy' }
	],
	Alternatives: [
		{ label: 'All Alternatives', href: publicAlternativesPath },
		{ label: 'Alternatives Categories', href: publicAlternativesCategoriesPath },
		{ label: 'Social media schedulers', href: publicAlternativesSocialSchedulerCategoryPath },
		{
			label: 'Directory submission services',
			href: publicAlternativesDirectorySubmissionCategoryPath
		},
		{ label: 'Compare', href: publicComparePath }
	],
	Tools: [
		{ label: 'All Free tools', href: publicToolsPath },
		{ label: 'Skill Builder', href: publicSkillBuilderPath },
		{ label: 'Photo Editor', href: publicPhotoEditorPath },
		{ label: 'Humanizer', href: publicHumanizerPath },
		{ label: 'Best Time to Post', href: publicBestTimeToPostPath },
		{ label: 'Payload Wizard', href: publicPayloadWizardPath }
	],
	Directories: [
		{ label: 'Build Your Backlinks', href: publicBuildBacklinksPath },
		{ label: 'Backlink Categories', href: publicBuildBacklinksCategoriesPath },
		{ label: 'Backlink Tags', href: publicBuildBacklinksTagsPath },
		{ label: 'All Playbooks', href: publicPlaybooksPath },
		{ label: 'All Building Blocks', href: publicBuildingBlocksPath },
		{ label: 'All Creators', href: publicCreatorsPath },
		{ label: 'Playbook Categories', href: publicPlaybooksCategoriesPath },
		{ label: 'Playbook Tags', href: publicPlaybooksTagsPath },
		{ label: 'Building Block Categories', href: publicBuildingBlocksCategoriesPath },
		{ label: 'Building Block Tags', href: publicBuildingBlocksTagsPath }
	],
	'Autonomous Agent Integrations': publicFooterAutonomousAgentIntegrationLinks,
	'MCP Integrations': publicFooterMcpIntegrationLinks,
	'Supported Social Channels': publicFooterSupportedSocialChannelLinks,
	'Supported Directory Channels': publicFooterSupportedDirectoryChannelLinks,
	'Payload Wizard Tools': publicFooterPayloadWizardLinks,
	'Skill Builder Tools': publicFooterSkillBuilderLinks,
	'Photo Editor Tools': publicFooterPhotoEditorLinks,
	'Humanizer Tools': publicFooterHumanizerLinks,
	'Best Time to Post Tools': publicFooterBestTimeToPostLinks,
	APIs: publicFooterApisLinks,
	'Posting API Platforms': publicFooterPostingApiPlatformLinks,
	'Scheduling API Platforms': publicFooterSchedulingApiPlatformLinks,
};

/** Full footer columns including doc-derived sections. Await from server loads after docs preload. */
export async function getPublicFooterLinks(
	marketingConfig?: Record<string, string> | null
): Promise<PublicFooterLinksMap> {
	await preloadDocsRegistry();

	const discordHref = resolveSocialProfileHref('SOCIAL_LINKS_DISCORD', marketingConfig);
	const companyLinks = PUBLIC_FOOTER_LINKS_STATIC.Company.map((link) =>
		link.label === 'Discord' ? { ...link, href: discordHref } : link
	);

	return {
		...PUBLIC_FOOTER_LINKS_STATIC,
		Company: companyLinks,
		'How to self-host with different social channels':
			buildPublicFooterSelfHostSocialIntegrationLinks()
	};
}
