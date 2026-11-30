import type { IconName } from '$data/icons';
import { icons } from '$data/icons';

import type { PublicFaqItem } from '$lib/content/constants/faq';
import {
	faqHrefAgent,
	faqHrefDocs,
	faqLink,
	publicFaqHref
} from '$lib/content/utils/publicFaqLinks';
import type {
	FeaturesOrderedStep,
	PublicAgentComparisonSection,
	PublicAgentFeatureSection,
	PublicLandingWorkflowSection
} from '$lib/content/constants/agents/types';
import { PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION } from '$lib/content/constants/agents/general';
import {
	getMcpClientConfig,
	MCP_TOKEN_PLACEHOLDER,
	resolveMcpBaseUrl,
	type McpClient
} from '$lib/developers/utils/getMcpClientConfig';
import {
	getMcpInstallSafariContentId,
	getMcpVerifyMockThemeForClient,
	getMcpVerifySafariContentId
} from '$lib/ui/templates/device-mocks/safari/mcpClientVerifyMockConfig';
import { getMcpWorkflowScheduleContentId } from '$lib/ui/templates/device-mocks/safari/mcpWorkflowScheduleMockConfig';
import { getMcpWorkflowAnalyticsContentId } from '$lib/ui/templates/device-mocks/safari/mcpWorkflowAnalyticsMockConfig';
import {
	buildPublishApprovalFaqAnswer,
	COMPARISON_PUBLISH_CHOICE_FEATURE,
	MCP_CLIENT_PUBLISH_CHOICE_TAGLINE,
	WORKFLOW_PUBLISH_CHOICE_SENTENCE
} from '$lib/content/constants/schedulingPublishChoice';

import { resolveMcpClientAudienceCards } from '$lib/content/constants/agents/ecosystems';
import { mergeMcpLandingFaqItems } from '$lib/content/constants/mcps/mergeMcpLandingFaqItems';
import type { McpLandingSeed, PublicMcpIntegrationViewModel, PublicMcpLandingPageViewModel } from '$lib/content/constants/mcps/types';

function buildMcpAudienceSection(
	label: string,
	workflowPhrase: string
): Pick<PublicMcpLandingPageViewModel, 'audienceSubtitle' | 'audienceTitle' | 'audienceCards'> {
	return {
		audienceSubtitle: `Built for ${label}`,
		audienceTitle: `Who connects ${label} to OpenQuok?`,
		audienceCards: [
			{
				iconName: icons.CustomizedDrawnLaptop.name,
				iconClass: 'text-sky-400',
				title: 'IDE & workflow users',
				description: `Stay in ${workflowPhrase}. Schedule posts from your agent. You do not open another dashboard.`,
				containerClass: 'h-full min-h-[18rem]'
			},
			{
				iconName: icons.CustomizedDrawnRobot.name,
				iconClass: 'text-cyan-400',
				title: 'Developers & builders',
				description: `Connect OpenQuok over MCP with a programmatic token. ${label} lists channels. It schedules with structured tools.`,
				containerClass: 'h-full min-h-[18rem]'
			},
			{
				iconName: icons.CustomizedDrawnHouse.name,
				iconClass: 'text-teal-400',
				title: 'Startup founders',
				description: `Schedule across Facebook, Instagram, Threads, YouTube, and TikTok. ${MCP_CLIENT_PUBLISH_CHOICE_TAGLINE}`,
				containerClass: 'h-full min-h-[18rem]'
			}
		]
	};
}

function buildMcpAgentHostSkillLinks(): string {
	return `${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')}, ${faqLink(publicFaqHref.thinkrailLanding, 'ThinkRail')}, ${faqLink(faqHrefAgent('openclaw'), 'OpenClaw')}, or ${faqLink(faqHrefAgent('hermes'), 'Hermes')}`;
}

function buildMcpFaqItems(label: string, slug: string): PublicFaqItem[] {
	const mcpClientGuide = faqHrefDocs(`mcp-setup-guides/${slug}`);
	const agentHosts = buildMcpAgentHostSkillLinks();
	return [
		{
			title: `What is OpenQuok MCP for ${label}?`,
			description: `OpenQuok exposes scheduling tools over MCP. ${label} can list channels, read platform limits, and draft or schedule posts. You approve in your workspace. See ${faqLink(publicFaqHref.mcpGettingStarted, 'MCP getting started')} or the ${faqLink(mcpClientGuide, `${label} MCP setup guide`)}.`
		},
		{
			title: 'Do I need the CLI or openquok-core skill?',
			description: `No. ${label} connects over MCP with an opo_ token. Use openquok-core on ${agentHosts} for deeper skill workflows. See ${faqLink(publicFaqHref.agentSetupGuides, 'agent setup guides')}.`
		},
		{
			title: `Why use ${label} MCP instead of an agent host?`,
			description: `${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')}, ${faqLink(publicFaqHref.thinkrailLanding, 'ThinkRail')}, ${faqLink(faqHrefAgent('openclaw'), 'OpenClaw')}, and ${faqLink(faqHrefAgent('hermes'), 'Hermes')} fit always-on chat and messaging. ${label} fits when OpenQuok should live in your editor or terminal. Pick ${label} when you already ship there. Pick an agent host for messaging and scale. Many teams use both.`
		},
		{
			title: 'How do I authenticate?',
			description: `Create an OAuth app. Generate an opo_ token under Developers → Access. Paste the MCP config. See ${faqLink(publicFaqHref.oauthApps, 'OAuth2 for apps')} and the ${faqLink(mcpClientGuide, `${label} MCP setup`)}.`
		},
		{
			title: 'How do I verify the connection?',
			description: `Start a fresh session. Ask: List my connected social media accounts. See the ${faqLink(mcpClientGuide, `${label} MCP setup guide`)} for the verify step.`
		},
		{
			title: 'Which social platforms are supported?',
			description: `Facebook, Instagram, Threads, YouTube, TikTok, LinkedIn, and X are supported today. See ${faqLink(publicFaqHref.channels, 'Supported channels')} and the ${faqLink(publicFaqHref.socialIntegration, 'channel setup guides')}.`
		},
		{
			title: `Does ${label} publish immediately or wait for approval?`,
			description: buildPublishApprovalFaqAnswer(label)
		}
	];
}

function buildMcpIntegrationsSetupStep(stepId: number, label: string): FeaturesOrderedStep {
	return {
		id: stepId,
		title: `${stepId}. Integrate & customize other skills or MCPs`,
		content: `Add Bloom MCP, RevenueCat MCP, or a playbook from the Building Blocks and Playbooks hubs beside openquok-core in ${label}. Find your own viral formats and scale.`,
		animatedContent: 'agent-integrations',
		mediaAlt: 'Agent skills and integrations with OpenQuok',
		iconName: icons.Sparkles.name
	};
}

type McpStepBuildContext = {
	label: string;
	mcpClient: McpClient;
	installTheme: ReturnType<typeof getMcpVerifyMockThemeForClient>;
	mcpInstallCommand: string;
};

type McpSetupStepVisual = Partial<
	Pick<
		FeaturesOrderedStep,
		'deviceMock' | 'deviceMockContent' | 'terminalCode' | 'mockUrl' | 'mediaAlt'
	>
>;

/** Declarative step shape — edit titles, icons, and media here; per-client copy stays in MCP_LANDING_SEEDS. */
type McpSetupStepTemplate = {
	title: string;
	/** When true, title becomes "{title} {label}" (e.g. "Install Cursor"). */
	suffixLabel?: boolean;
	iconName: IconName;
	resolveVisual: (ctx: McpStepBuildContext) => McpSetupStepVisual;
	/** When set, overrides seed copy for this step (skill flow uses this for steps 2–3). */
	resolveContent?: (ctx: McpStepBuildContext, seedContent?: string) => string;
};

const MCP_SETUP_STEP_TEMPLATES: readonly McpSetupStepTemplate[] = [
	{
		title: 'Install',
		suffixLabel: true,
		iconName: icons.Terminal.name,
		resolveVisual: ({ label, mcpClient, installTheme }) => ({
			deviceMock: 'safari',
			deviceMockContent: getMcpInstallSafariContentId(mcpClient),
			mockUrl: installTheme.mockUrl,
			mediaAlt: `${label} documentation at ${installTheme.mockUrl}`
		})
	},
	{
		title: 'Generate your token',
		iconName: icons.OpenQuok.name,
		resolveVisual: () => ({
			deviceMock: 'settings-panel',
			deviceMockContent: 'programmatic-access-token',
			mediaAlt: 'Generate a programmatic access token in Developers Access'
		})
	},
	{
		title: 'Add OpenQuok MCP',
		iconName: icons.OpenQuok.name,
		resolveVisual: ({ mcpClient, mcpInstallCommand }) => ({
			deviceMock: 'terminal',
			terminalCode: mcpInstallCommand,
			mediaAlt: `Add OpenQuok MCP configuration for ${mcpClient}`
		})
	},
	{
		title: 'Verify in your client',
		iconName: icons.Check.name,
		resolveVisual: ({ mcpClient }) => ({
			deviceMock: 'desktop',
			deviceMockContent: getMcpVerifySafariContentId(mcpClient),
			mediaAlt: `Verify OpenQuok MCP in ${mcpClient}`
		})
	}
];

const MCP_SKILL_SETUP_STEP_TEMPLATES: readonly McpSetupStepTemplate[] = [
	{
		title: 'Install',
		suffixLabel: true,
		iconName: icons.Terminal.name,
		resolveVisual: ({ label, mcpClient, installTheme }) => ({
			deviceMock: 'safari',
			deviceMockContent: getMcpInstallSafariContentId(mcpClient),
			mockUrl: installTheme.mockUrl,
			mediaAlt: `${label} documentation at ${installTheme.mockUrl}`
		}),
		resolveContent: (_ctx, installStep) => installStep ?? ''
	},
	{
		title: 'Install openquok-core',
		iconName: icons.Terminal.name,
		resolveVisual: () => ({
			deviceMock: 'terminal',
			deviceMockContent: 'openquok-skill-install',
			mediaAlt: 'Install openquok-core skill and authenticate the OpenQuok CLI'
		}),
		resolveContent: ({ label }) =>
			`'Add openquok-core skill and authenticate the CLI once.' — ${label} discovers commands from SKILL.md in your project.`
	},
	{
		title: 'Verify in your client',
		iconName: icons.Check.name,
		resolveVisual: ({ label, mcpClient }) => ({
			deviceMock: 'desktop',
			deviceMockContent: getMcpWorkflowScheduleContentId(mcpClient),
			mediaAlt: `Verify openquok-core skill in ${label}`
		}),
		resolveContent: ({ label }) =>
			`Start a fresh ${label} session and ask: List my connected social media accounts — the agent should read the skill and return your workspace channels.`
	}
];

function createMcpStepBuildContext(label: string, mcpClient: McpClient): McpStepBuildContext {
	return {
		label,
		mcpClient,
		installTheme: getMcpVerifyMockThemeForClient(mcpClient),
		mcpInstallCommand: getMcpClientConfig(
			mcpClient,
			'header',
			resolveMcpBaseUrl(),
			MCP_TOKEN_PLACEHOLDER
		).config
	};
}

function formatMcpSetupStepTitle(
	stepNumber: number,
	{ title, suffixLabel }: McpSetupStepTemplate,
	label: string
): string {
	const stepTitle = suffixLabel ? `${title} ${label}` : title;
	return `${stepNumber}. ${stepTitle}`;
}

function buildSetupStepsFromTemplates(
	templates: readonly McpSetupStepTemplate[],
	seedContents: readonly string[] | null,
	ctx: McpStepBuildContext,
	integrationsStepId: number
): FeaturesOrderedStep[] {
	return [
		...templates.map((template, index) => ({
			id: index + 1,
			title: formatMcpSetupStepTitle(index + 1, template, ctx.label),
			content: template.resolveContent
				? template.resolveContent(ctx, seedContents?.[index])
				: (seedContents?.[index] ?? ''),
			iconName: template.iconName,
			...template.resolveVisual(ctx)
		})),
		buildMcpIntegrationsSetupStep(integrationsStepId, ctx.label)
	];
}

function toSetupSteps(
	label: string,
	steps: readonly [string, string, string, string],
	mcpClient: McpClient
): FeaturesOrderedStep[] {
	return buildSetupStepsFromTemplates(
		MCP_SETUP_STEP_TEMPLATES,
		steps,
		createMcpStepBuildContext(label, mcpClient),
		5
	);
}

export function toSkillSetupSteps(
	label: string,
	installStep: string,
	mcpClient: McpClient
): FeaturesOrderedStep[] {
	return buildSetupStepsFromTemplates(
		MCP_SKILL_SETUP_STEP_TEMPLATES,
		[installStep],
		createMcpStepBuildContext(label, mcpClient),
		4
	);
}

function buildMcpWorkflowSection(
	label: string,
	mcpClient: McpClient,
	workflowPhrase: string
): PublicLandingWorkflowSection {
	return {
		subtitle: `Prompt from ${workflowPhrase}`,
		title: 'One prompt, cross-channel schedule',
		description: `Describe what to publish in ${label}. The agent lists your connected channels, attaches media, and queues posts for the time you pick. ${WORKFLOW_PUBLISH_CHOICE_SENTENCE}`,
		deviceMock: 'desktop',
		deviceMockContent: getMcpWorkflowScheduleContentId(mcpClient),
		imageAlt: `Schedule social posts from ${label} via OpenQuok MCP`
	};
}

function buildMcpFeatureSections(label: string, mcpClient: McpClient): PublicAgentFeatureSection[] {
	const scheduleContentId = getMcpWorkflowScheduleContentId(mcpClient);
	const analyticsContentId = getMcpWorkflowAnalyticsContentId(mcpClient);

	return [
		{
			subtitle: 'Minimal setup',
			title: 'stay in your editor or terminal, connect once, schedule without switching apps',
			description: `${label} is built for focused sessions where you already ship work. Paste one MCP config. OpenQuok tools live inside that flow. List channels, draft posts, and queue schedules. You do not open another dashboard or chat app.`,
			parallelMocks: [
				{
					deviceMock: 'settings-panel',
					deviceMockContent: 'programmatic-access-token',
					imageAlt: 'Generate a programmatic OpenQuok access token'
				},
				{
					deviceMock: 'desktop',
					deviceMockContent: getMcpVerifySafariContentId(mcpClient),
					imageAlt: `Verify OpenQuok MCP connection inside ${label}`
				}
			],
			imageAlt: `Connect OpenQuok to ${label} with a token and in-client verification`,
			mediaOnRight: true,
			cliCommandsTitle: 'First prompt to try',
			cliCommands: `List my connected social media accounts`
		},
		{
			subtitle: 'Kanban + smart filters',
			title: 'Review every AI draft, sign off confidently, before it goes live',
			description:
				'Move agent-generated posts from draft to review to scheduled on a kanban board. Use the same smart filters as your calendar. Approve quality at scale. Do not trust autopilot.',
			bentoId: 'agent-multi-platform-bulk-scheduling',
			mediaOnRight: false,
			cliCommandsTitle: 'Example prompts',
			cliCommands: `Move post <id> to review and add a note to check the CTA before schedule`
		},
		{
			subtitle: 'Analytics',
			title: 'Ask what worked, see winners, and adapt from chat',
			description: `Ask ${label} to pull impressions, engagement, and post insights for any connected channel. Compare without opening the dashboard.`,
			deviceMock: 'desktop',
			deviceMockContent: analyticsContentId,
			imageAlt: `${label} chat showing OpenQuok platform and post analytics`,
			mediaOnRight: true,
			cliCommandsTitle: 'Example prompts',
			cliCommands: `What performed best on my channels over the last 30 days?
Break down likes, comments, and shares for post <id>`
		},
		{
			subtitle: 'Scale what works',
			title: 'when a format hits, scale by adding workspaces and parallel sessions',
			description: `Spot a winner in analytics. Clone more dedicated workspaces for the next client or brand. Parallel ${label} sessions queue posts and pull metrics. Multi-workspace isolation keeps credentials and channels from mixing as you scale.`,
			parallelMocks: [
				{
					deviceMock: 'desktop',
					deviceMockContent: scheduleContentId,
					imageAlt: `${label} desktop session scheduling posts in parallel`
				},
				{
					deviceMock: 'desktop',
					deviceMockContent: analyticsContentId,
					imageAlt: `Second ${label} desktop session pulling live analytics concurrently`
				}
			],
			mediaOnRight: false,
			cliCommandsTitle: 'Parallel sessions',
			cliCommands: `# Workspace A — launch (client brand)
Queue my launch thread for Tue 9am across Facebook and Instagram

# Workspace B — another client (switch workspace + token)
List draft posts waiting for review in this workspace

# Same workspace — metrics in parallel
What performed best on my channels over the last 7 days?`
		}
	];
}

function buildMcpComparisonSection(
	label: string,
	workflowPhrase: string
): PublicAgentComparisonSection {
	return {
		subtitle: 'comparisons',
		title: 'MCP-native scheduling, not another dashboard',
		description:
			'Most social scheduler SaaS keeps you in a browser tab. OpenQuok is built for MCP clients in your editor and terminal.',
		withoutTitle: 'Typical social scheduler SaaS',
		withTitle: `OpenQuok + ${label}`,
		points: [
			{
				pain: 'Copy posts between your AI session and a separate scheduling tool',
				feature: `Stay in ${workflowPhrase}. Schedule from ${label} in one session`
			},
			{
				pain: 'Siloed API keys and workflows that do not compose with your agent stack',
				feature:
					'Connect over MCP. Credentials stay in your workspace'
			},
			{
				pain: 'Custom integrations you maintain for every tool and channel',
				feature:
					'Built-in MCP tools that upload media and schedule with structured responses'
			},
			{
				pain: "Locked to one vendor's models or automation layer",
				feature: `Works with any model ${label} supports — Claude, GPT, Gemini, and more`
			},
			{
				pain: 'Autopilot publishing with no human checkpoint',
				feature: COMPARISON_PUBLISH_CHOICE_FEATURE
			}
		]
	};
}

export function buildMcpLandingPage(seed: McpLandingSeed): PublicMcpLandingPageViewModel {
	const {
		slug,
		label,
		mcpClient,
		icon,
		hubDescription,
		heroDescription,
		metaDescription,
		workflowPhrase,
		setupSteps,
		overrides
	} = seed;

	const audience = buildMcpAudienceSection(label, workflowPhrase);
	const defaultFeatureSections = buildMcpFeatureSections(label, mcpClient);
	const featureSections = overrides?.firstFeatureSection
		? [overrides.firstFeatureSection, ...defaultFeatureSections.slice(1)]
		: defaultFeatureSections;

	return {
		pageType: 'mcp-client',
		slug,
		agentId: slug,
		agentLabel: label,
		mcpClient,
		icon,
		available: true,
		metaTitle: `${label} MCP Social Media for OpenQuok`,
		metaDescription,
		hubDescription,
		keywords: [
			`${label} MCP`,
			`${label} MCP social media scheduler`,
			`schedule social media via ${label}`,
			'OpenQuok MCP',
			'MCP social media scheduler',
			'schedule posts via MCP',
			'agentic social media',
			'agentic social media scheduler',
			'programmatic token MCP'
		],
		heroTitle: `Schedule social media from ${label} then you approve`,
		heroDescription,
		docsPath: `/docs/mcp-setup-guides/${slug}`,
		workflowSection: buildMcpWorkflowSection(label, mcpClient, workflowPhrase),
		audienceSubtitle: audience.audienceSubtitle,
		audienceTitle: audience.audienceTitle,
		audienceCards: resolveMcpClientAudienceCards(
			overrides?.audienceCards ?? audience.audienceCards,
			slug
		),
		setupStepsSubtitle: 'How it works',
		setupStepsTitle: `Five steps,to ${label} + OpenQuok`,
		setupSteps: toSetupSteps(label, setupSteps, mcpClient),
		skillSetupStepsSubtitle: 'How it works',
		skillSetupStepsTitle: `Four steps,to ${label} + openquok-core`,
		skillSetupSteps: toSkillSetupSteps(label, setupSteps[0], mcpClient),
		featureSections,
		opportunitiesPreviewSection: PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION,
		comparisonSection: buildMcpComparisonSection(label, workflowPhrase),
		faqSubtitle: 'Frequently asked questions',
		faqTitle: `${label} + OpenQuok MCP, answered`,
		faqDescription: `Connect ${label} to OpenQuok over MCP — authentication, verification, and scheduling posts from chat.`,
		faqItems: mergeMcpLandingFaqItems(buildMcpFaqItems(label, slug), overrides)
	};
}

