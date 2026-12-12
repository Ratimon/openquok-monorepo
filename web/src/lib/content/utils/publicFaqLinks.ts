import { getRootPathPublicAgent, getRootPathPublicAgentChannel, getRootPathPublicAgents } from '$lib/area-public/constants/getRootPathPublicAgents';
import {
	getRootPathPublicAlternatives,
	getRootPathPublicAlternativesTarget
} from '$lib/area-public/constants/getRootPathPublicAlternatives';
import { getRootPathPublicBlogPost } from '$lib/area-public/constants/getRootPathPublicBlog';
import {
	getRootPathPublicBuildingBlocks,
	getRootPathPublicBuildingBlocksCategories,
	getRootPathPublicBuildingBlocksTag,
	getRootPathPublicBuildingBlocksTags
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { getRootPathPublicChannel, getRootPathPublicChannels } from '$lib/area-public/constants/getRootPathPublicChannels';
import { getRootPathPublicCompare, getRootPathPublicComparePair } from '$lib/area-public/constants/getRootPathPublicCompare';
import {
	getRootPathPublicDocs,
	getRootPathPublicDocsInstallationDocker,
	getRootPathPublicDocsInstallationDockerCompose
} from '$lib/area-public/constants/getRootPathPublicDocs';
import {
	getRootPathPublicBuildBacklinksCategories,
	getRootPathPublicBuildBacklinksTags
} from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import {
	getRootPathPublicPlaybooks,
	getRootPathPublicPlaybooksCategories,
	getRootPathPublicPlaybooksTag,
	getRootPathPublicPlaybooksTags
} from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import {
	getRootPathSocialMediaPostingApi,
	getRootPathSocialMediaSchedulingApi
} from '$lib/area-public/constants/getRootPathPublicApiMarketing';
import { getRootPathPublicBrowserExtensionLanding } from '$lib/area-public/constants/getRootPathPublicBrowserExtensionLanding';
import { getRootPathPublicDirectorySubmissionTool } from '$lib/area-public/constants/getRootPathPublicDirectorySubmissionTool';
import { getRootPathPublicSelfHosting } from '$lib/area-public/constants/getRootPathPublicSelfHosting';
import { getRootPathPublicSocialAutopilotLanding } from '$lib/area-public/constants/getRootPathPublicSocialAutopilotLanding';
import {
	getRootPathPublicBestTimeToPost,
	getRootPathPublicBestTimeToPostChannel,
	getRootPathPublicHumanizer,
	getRootPathPublicHumanizerChannel,
	getRootPathPublicPayloadWizard,
	getRootPathPublicPayloadWizardChannel,
	getRootPathPublicPhotoEditor,
	getRootPathPublicPhotoEditorChannel,
	getRootPathPublicSkillBuilder,
	getRootPathPublicSkillBuilderChannel,
	getRootPathPublicTools
} from '$lib/area-public/constants/getRootPathPublicTools';
import { route } from '$lib/utils/path';
import {
	getPublicBrowserExtensionChromeStoreCtaHref,
	PUBLIC_BROWSER_EXTENSION_CHROME_STORE_CTA_LABEL
} from '$lib/content/constants/landing/browser-extension-chrome-cta';

/** First-party GitHub repo (followable). Keep in sync with `docsSite.social.github`. */
export const OPENQUOK_GITHUB_REPO_HREF = 'https://github.com/Ratimon/openquok-monorepo';

/** Root-relative FAQ anchor (no `rel="nofollow"` on first-party links). */
export function faqLink(href: string, label: string): string {
	return `<a href="${href}">${label}</a>`;
}

/** Third-party FAQ anchor (`target="_blank"`, policy-aligned `rel` — no import from `externalLinkRel` to avoid config↔faq init cycle). */
export function faqExternalLink(href: string, label: string): string {
	const trimmed = href.trim();
	let rel = 'noopener noreferrer nofollow';
	try {
		const host = new URL(trimmed).hostname.replace(/^www\./, '').toLowerCase();
		if (host === 'openquok.com' || host.endsWith('.openquok.com')) {
			rel = 'noopener noreferrer';
		}
	} catch {
		// keep default
	}
	return `<a href="${trimmed}" target="_blank" rel="${rel}">${label}</a>`;
}

/** Chrome Web Store listing for the published OpenQuok extension. */
export function faqLinkChromeWebStore(
	label: string = PUBLIC_BROWSER_EXTENSION_CHROME_STORE_CTA_LABEL
): string {
	return faqExternalLink(getPublicBrowserExtensionChromeStoreCtaHref(), label);
}

/** Docs page under `/docs/{slug…}` (slug without leading slash). */
export function faqHrefDocs(docsSlug: string): string {
	return route(`${getRootPathPublicDocs()}/${docsSlug}`);
}

/** Public blog post: `/blog/{slug}`. */
export function faqHrefBlogPost(slug: string): string {
	return route(getRootPathPublicBlogPost(slug));
}

/** Agent host or MCP client landing: `/agents/{slug}`. */
export function faqHrefAgent(agentSlug: string): string {
	return route(getRootPathPublicAgent(agentSlug));
}

/** Head-to-head compare page: `/compare/{productA}/{productB}`. */
export function faqHrefComparePair(productA: string, productB: string): string {
	return route(getRootPathPublicComparePair(productA, productB));
}

/** Self-host operator setup doc — anchor label must include “self-host”. */
export function faqLinkSelfHostChannelSetup(docsPath: string, platformLabel: string): string {
	return faqLink(route(docsPath), `self-host ${platformLabel} setup guide`);
}

/** Shared first-party destinations for landing, pricing, and pSEO FAQ answers. */
export const publicFaqHref = {
	signUp: route('sign-up'),
	connectChannelsGuide: faqHrefDocs('channels/connect'),
	pricing: route('pricing'),
	billing: faqHrefDocs('billing'),
	billingLimits: faqHrefDocs('billing/limits'),
	billingSubscription: faqHrefDocs('billing/subscription'),
	billingDowngrades: faqHrefDocs('billing/downgrades'),
	cloud: faqHrefDocs('cloud'),
	cloudTrial: faqHrefDocs('cloud/trial'),
	cloudPlans: faqHrefDocs('cloud/plans'),
	docsQuickstart: faqHrefDocs('getting-started/quickstart'),
	docsGlossary: faqHrefDocs('getting-started/glossary'),
	docsCreatingPosts: faqHrefDocs('creating-posts'),
	docsSchedulingRepeat: `${faqHrefDocs('creating-posts/scheduling')}#repeating-a-post`,
	docsKanban: faqHrefDocs('posts-management/kanban'),
	docsCalendar: faqHrefDocs('posts-management/calendar'),
	docsTemplates: faqHrefDocs('posts-management/templates'),
	docsSignatures: faqHrefDocs('settings/signatures'),
	docsTeam: faqHrefDocs('settings/team'),
	docsApprovals: faqHrefDocs('posts-management/approvals'),
	docsDevelopers: faqHrefDocs('settings/developers'),
	docsInsights: faqHrefDocs('insights/workspace-analytics'),
	docsDirectoryAnalytics: faqHrefDocs('insights/directory-analytics'),
	docsPlaybooks: faqHrefDocs('saved'),
	docsPlaybooksExplore: faqHrefDocs('saved/explore-and-bookmarks'),
	docsPlaybooksMyLibrary: faqHrefDocs('saved/my-library'),
	docsPlaybooksCompose: faqHrefDocs('saved/compose-a-playbook'),
	docsSavedBacklinks: faqHrefDocs('saved/backlinks'),
	docsThreadsComments: faqHrefDocs('creating-posts/threads-and-comments'),
	docsAiGeneration: faqHrefDocs('creating-posts/ai-generation'),
	docsBusinessProfiles: faqHrefDocs('channels/channel-groups'),
	docsManageChannels: faqHrefDocs('channels/manage'),
	docsConnectRules: faqHrefDocs('platforms/connect-rules'),
	docsHelp: faqHrefDocs('help'),
	channels: route(getRootPathPublicChannels()),
	agents: route(getRootPathPublicAgents()),
	tools: route(getRootPathPublicTools()),
	compare: route(getRootPathPublicCompare()),
	compareOpenquokBuffer: faqHrefComparePair('openquok', 'buffer'),
	compareOpenquokHootsuite: faqHrefComparePair('openquok', 'hootsuite'),
	compareOpenquokLater: faqHrefComparePair('openquok', 'later'),
	compareOpenquokPostiz: faqHrefComparePair('openquok', 'postiz'),
	compareBlotatoBuffer: faqHrefComparePair('blotato', 'buffer'),
	compareRecurpostBuffer: faqHrefComparePair('buffer', 'recurpost'),
	compareMixpostPostiz: faqHrefComparePair('mixpost', 'postiz'),
	comparePostizPostBridge: faqHrefComparePair('post-bridge', 'postiz'),
	alternatives: route(getRootPathPublicAlternatives()),
	alternativesLater: route(getRootPathPublicAlternativesTarget('later')),
	playbooks: route(getRootPathPublicPlaybooks()),
	playbooksCategories: route(getRootPathPublicPlaybooksCategories()),
	playbooksTags: route(getRootPathPublicPlaybooksTags()),
	buildBacklinksCategories: route(getRootPathPublicBuildBacklinksCategories()),
	buildBacklinksTags: route(getRootPathPublicBuildBacklinksTags()),
	buildingBlocks: route(getRootPathPublicBuildingBlocks()),
	buildingBlocksCategories: route(getRootPathPublicBuildingBlocksCategories()),
	buildingBlocksTags: route(getRootPathPublicBuildingBlocksTags()),
	selfHostingLanding: route(getRootPathPublicSelfHosting()),
	browserExtensionLanding: route(getRootPathPublicBrowserExtensionLanding()),
	socialMediaManagementLanding: route(getRootPathPublicSocialAutopilotLanding()),
	directorySubmissionToolLanding: route(getRootPathPublicDirectorySubmissionTool()),
	buildBacklinks: route('build-backlinks'),
	dockerCompose: route(getRootPathPublicDocsInstallationDockerCompose()),
	dockerPreBuiltImages: route(getRootPathPublicDocsInstallationDocker()),
	productionDeployment: faqHrefDocs('installation/production-deployment'),
	cliGettingStarted: faqHrefDocs('getting-started-for-cli'),
	cliManagingPosts: faqHrefDocs('cli-usages/managing-posts'),
	cliAnalytics: faqHrefDocs('cli-usages/analytics'),
	agentSetupGuides: faqHrefDocs('agent-setup-guides'),
	grokBotAgentGuide: faqHrefDocs('agent-setup-guides/grok-bot'),
	grokBuildAgentGuide: faqHrefDocs('mcp-setup-guides/grok-build'),
	opencodeAgentGuide: faqHrefDocs('mcp-setup-guides/opencode'),
	dotsAgentGuide: faqHrefDocs('agent-setup-guides/dots'),
	metaMuseAgentGuide: faqHrefDocs('agent-setup-guides/meta-muse'),
	thinkrailAgentGuide: faqHrefDocs('agent-setup-guides/thinkrail'),
	orcaAgentGuide: faqHrefDocs('agent-setup-guides/orca'),
	manusAgentGuide: faqHrefDocs('agent-setup-guides/manus'),
	cueAgentGuide: faqHrefDocs('agent-setup-guides/cue'),
	rakazoAgentGuide: faqHrefDocs('agent-setup-guides/rakazo'),
	openbotAgentGuide: faqHrefDocs('agent-setup-guides/openbot'),
	geminiAgentGuide: faqHrefDocs('agent-setup-guides/gemini'),
	mcpSetupGuides: faqHrefDocs('mcp-setup-guides'),
	cliSetupGuides: faqHrefDocs('getting-started-for-cli'),
	mcpGettingStarted: faqHrefDocs('getting-started-for-mcp'),
	publicApi: faqHrefDocs('getting-started-for-public-api'),
	publicApiProviders: faqHrefDocs('public-api-providers'),
	socialMediaPostingApi: route(getRootPathSocialMediaPostingApi()),
	socialMediaSchedulingApi: route(getRootPathSocialMediaSchedulingApi()),
	oauthApps: faqHrefDocs('oauth2-for-apps'),
	socialIntegration: faqHrefDocs('social-integration'),
	channelGroups: faqHrefDocs('apis-integrations/groups'),
	cliThreads: faqHrefDocs('cli-examples/threads'),
	cliX: faqHrefDocs('cli-examples/x'),
	cliFacebook: faqHrefDocs('cli-examples/facebook'),
	cliInstagram: faqHrefDocs('cli-examples/instagram'),
	cliTiktok: faqHrefDocs('cli-examples/tiktok'),
	cliLinkedin: faqHrefDocs('cli-examples/linkedin'),
	cliBluesky: faqHrefDocs('cli-examples/bluesky'),
	cliYoutube: faqHrefDocs('cli-examples/youtube'),
	cliDevto: faqHrefDocs('cli-examples/devto'),
	cliSkool: faqHrefDocs('cli-examples/skool'),
	cliReddit: faqHrefDocs('cli-examples/reddit'),
	cliPeerpush: faqHrefDocs('cli-examples/peerpush'),
	cliUneed: faqHrefDocs('cli-examples/uneed'),
	cliOpenLaunch: faqHrefDocs('cli-examples/open-launch'),
	cliDirectoryLaunch: faqHrefDocs('cli-usages/directory-launch'),
	humanizerTool: route(getRootPathPublicHumanizer()),
	skillBuilderTool: route(getRootPathPublicSkillBuilder()),
	photoEditorTool: route(getRootPathPublicPhotoEditor()),
	bestTimeToPostTool: route(getRootPathPublicBestTimeToPost()),
	publishListingGuide: faqHrefDocs('publish-listings/publish-your-listing'),
	listingTypesGuide: faqHrefDocs('publish-listings/listing-types'),
	grokBotLanding: faqHrefAgent('grok-bot'),
	grokBuildLanding: faqHrefAgent('grok-build'),
	opencodeLanding: faqHrefAgent('opencode'),
	dotsLanding: faqHrefAgent('dots'),
	openclawLanding: faqHrefAgent('openclaw'),
	chatgptLanding: faqHrefAgent('chatgpt'),
	metaMuseLanding: faqHrefAgent('meta-muse'),
	museCodeLanding: faqHrefAgent('muse-code'),
	thinkrailLanding: faqHrefAgent('thinkrail'),
	orcaLanding: faqHrefAgent('orca'),
	manusLanding: faqHrefAgent('manus'),
	cueLanding: faqHrefAgent('cue'),
	cursorLanding: faqHrefAgent('cursor'),
	cursorMcpGuide: faqHrefDocs('mcp-setup-guides/cursor'),
	antigravityCliLanding: faqHrefAgent('antigravity-cli'),
	androidStudioLanding: faqHrefAgent('android-studio'),
	geminiLanding: faqHrefAgent('gemini'),
	claudeDuetLanding: faqHrefAgent('claude-duet'),
	rakazoLanding: faqHrefAgent('rakazo'),
	openbotLanding: faqHrefAgent('openbot'),
	mausbotLanding: faqHrefAgent('mausbot'),
	mausbotAgentGuide: faqHrefDocs('agent-setup-guides/mausbot'),
	tucanoLanding: faqHrefAgent('tucano'),
	tucanoAgentGuide: faqHrefDocs('agent-setup-guides/tucano'),
	codyncLanding: faqHrefAgent('codync'),
	codyncAgentGuide: faqHrefDocs('agent-setup-guides/codync'),
	claudeDuetAgentGuide: faqHrefDocs('agent-setup-guides/claude-duet'),
	claudeCodeLanding: faqHrefAgent('claude-code'),
	claudeDesktopLanding: faqHrefAgent('claude'),
	blogBufferAlternatives: faqHrefBlogPost(
		'best-buffer-alternatives-for-teams-that-approve-ai-content-before-posting'
	),
	blogSelfHost: faqHrefBlogPost(
		'how-to-self-host-openquok-with-cli-device-login-free-no-api-keys-on-your-agent'
	),
	blogGrokBot: faqHrefBlogPost('schedule-social-posts-from-grok-bot-with-openquok'),
	blogGrokBotSecondBrain: faqHrefBlogPost(
		'grokbot-second-brain-full-guide-openquok-ai-social-media-manager-full-prompts'
	),
	blogGrokBotVsOpenclaw: faqHrefBlogPost(
		'grok-bot-vs-openclaw-pick-your-openquok-social-scheduler-agent'
	),
	blogThinkrail: faqHrefBlogPost('schedule-social-posts-from-thinkrail-with-openquok'),
	blogHumanizerRewrite: faqHrefBlogPost(
		'how-openquok-humanizer-rewrites-a-draft-in-the-browser'
	),
	blogTeamCollaboration: faqHrefBlogPost(
		'team-collaboration-in-openquok-workspaces-clients-and-preview-links'
	),
	blogRedditAgents: faqHrefBlogPost('ai-agents-for-reddit-promote-without-getting-banned'),
	blogRedditSaasPlaybook: faqHrefBlogPost('reddit-marketing-for-saas-startups-a-practical-playbook'),
	blogOpenquokVsPostiz: faqHrefBlogPost(
		'openquok-vs-postiz-two-open-source-schedulers-different-strengths'
	),
	blogClaudeFacelessYoutube: faqHrefBlogPost(
		'claude-faceless-youtube-mini-documentary-explainers-animation'
	)
} as const;

/** FAQ title for programmatic scheduling (MCP, API, CLI) on channel landing pages. */
export function buildChannelProgrammaticSchedulingFaqTitle(schedulingTarget: string): string {
	return `Can I schedule ${schedulingTarget} from MCP, the API, or CLI?`;
}

/** FAQ title for programmatic directory launch (MCP, API, CLI) on directory channel landings. */
export function buildChannelProgrammaticDirectoryLaunchFaqTitle(launchTarget: string): string {
	return `Can I manage ${launchTarget} from MCP, the API, or CLI?`;
}

/** FAQ answer with MCP, directory launch CLI/API, and per-platform directory CLI example links. */
export function buildChannelProgrammaticDirectoryLaunchFaqDescription(params: {
	preparePhrase: string;
	cliExamplesHref: string;
	cliExamplesLabel: string;
	suffix?: string;
}): string {
	const { preparePhrase, cliExamplesHref, cliExamplesLabel, suffix } = params;
	const base = `${preparePhrase}, then follow ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup guides')} (directory tools list destinations and profiles), ${faqLink(publicFaqHref.cliDirectoryLaunch, 'directory launch CLI')}, the ${faqLink(publicFaqHref.publicApi, 'directory launch API')}, or ${faqLink(cliExamplesHref, cliExamplesLabel)}.`;
	return suffix ? `Yes. ${base} ${suffix}` : `Yes. ${base}`;
}

/** FAQ answer with MCP, CLI setup, public API, and per-platform CLI example links. */
export function buildChannelProgrammaticSchedulingFaqDescription(params: {
	connectPhrase: string;
	cliExamplesHref: string;
	cliExamplesLabel: string;
	suffix?: string;
}): string {
	const { connectPhrase, cliExamplesHref, cliExamplesLabel, suffix } = params;
	const base = `${connectPhrase}, then follow ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup guides')} (ask your assistant in chat to list integrations and queue posts), ${faqLink(publicFaqHref.cliSetupGuides, 'CLI setup guides')}, the ${faqLink(publicFaqHref.publicApi, 'create-post API')}, or ${faqLink(cliExamplesHref, cliExamplesLabel)}.`;
	return suffix ? `Yes. ${base} ${suffix}` : `Yes. ${base}`;
}

/** FAQ answer for cloud free trial plus self-host option on channel landing pages. */
export function buildChannelFreeTrialFaqDescription(params: {
	connectPhrase: string;
	activityPhrase?: string;
}): string {
	const activityPhrase = params.activityPhrase ?? 'schedule posts, and explore API access';
	return `Yes. ${params.connectPhrase}, ${activityPhrase} during the cloud free trial before upgrading to a paid plan that matches your channel and workspace limits. Plan details are on ${faqLink(publicFaqHref.pricing, 'Pricing')} for a free tier, or ${faqLink(publicFaqHref.selfHostingLanding, 'self-host OpenQuok')} you run yourself.`;
}

export type ChannelFaqLinks = {
	docs: string;
	channelLanding: string;
	playbooksTag: string;
	buildingBlocksTag: string;
};

/** Channel-tailored FAQ destinations (channel landings, tag hubs, setup docs). */
export function buildChannelFaqLinks(slug: string, docsPath: string): ChannelFaqLinks {
	const trimmedSlug = slug.trim();
	return {
		docs: route(docsPath),
		channelLanding: route(getRootPathPublicChannel(trimmedSlug)),
		playbooksTag: route(getRootPathPublicPlaybooksTag(trimmedSlug)),
		buildingBlocksTag: route(getRootPathPublicBuildingBlocksTag(trimmedSlug))
	};
}

export type AgentFaqLinks = {
	agentLanding: string;
	agentChannel: (channelSlug: string) => string;
	docs: string;
};

/** Agent×channel FAQ destinations (host landing, per-channel route, setup docs). */
export function buildAgentFaqLinks(agentSlug: string, docsPath: string): AgentFaqLinks {
	const trimmedAgentSlug = agentSlug.trim();
	return {
		agentLanding: route(getRootPathPublicAgent(trimmedAgentSlug)),
		agentChannel: (channelSlug: string) =>
			route(getRootPathPublicAgentChannel(trimmedAgentSlug, channelSlug)),
		docs: route(docsPath)
	};
}

export type ToolChannelFaqLinks = {
	toolLanding: string;
	toolChannel: string;
};

const TOOL_CHANNEL_PATH_BUILDERS: Record<
	string,
	{ landing: () => string; channel: (channelSlug: string) => string }
> = {
	humanizer: {
		landing: getRootPathPublicHumanizer,
		channel: getRootPathPublicHumanizerChannel
	},
	'skill-builder': {
		landing: getRootPathPublicSkillBuilder,
		channel: getRootPathPublicSkillBuilderChannel
	},
	'photo-editor': {
		landing: getRootPathPublicPhotoEditor,
		channel: getRootPathPublicPhotoEditorChannel
	},
	'best-time-to-post': {
		landing: getRootPathPublicBestTimeToPost,
		channel: getRootPathPublicBestTimeToPostChannel
	},
	'payload-wizard': {
		landing: getRootPathPublicPayloadWizard,
		channel: getRootPathPublicPayloadWizardChannel
	}
};

/** Tool×channel FAQ destinations (`/tools/{tool}` and `/tools/{tool}/{channelSlug}`). */
export function buildToolChannelFaqLinks(toolSlug: string, channelSlug: string): ToolChannelFaqLinks {
	const paths = TOOL_CHANNEL_PATH_BUILDERS[toolSlug.trim()];
	if (!paths) {
		throw new Error(`Unknown tool slug for FAQ links: ${toolSlug}`);
	}
	return {
		toolLanding: route(paths.landing()),
		toolChannel: route(paths.channel(channelSlug))
	};
}
