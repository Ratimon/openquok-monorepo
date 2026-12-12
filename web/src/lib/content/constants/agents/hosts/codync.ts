import { icons } from '$data/icons';

import { buildAgentHostPickerFaqDescription } from '$lib/content/constants/agents/decision-scenarios';
import type { PublicAgentHostLandingPageViewModel } from '$lib/content/constants/agents/types';
import { faqLink, publicFaqHref } from '$lib/content/utils/publicFaqLinks';
import {
	CODYNC_SKILL_INSTALL_OPTIONS,
	OPENQUOK_CLI_COMMAND_REFERENCE
} from '$lib/content/constants/agents/cli-command-reference';
import { PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION } from '$lib/content/constants/agents/general';
import { buildAgentCloudBrowserVsOpenQuokFaqItem } from '$lib/content/constants/agents/agentCloudSchedulingFaq';
import {
	buildPublishApprovalFaqAnswer,
	COMPARISON_PUBLISH_CHOICE_FEATURE,
	WORKFLOW_PUBLISH_CHOICE_SENTENCE
} from '$lib/content/constants/schedulingPublishChoice';

export const codyncAgent = {
	pageType: 'agent-host',
	slug: 'codync',
	agentId: 'codync',
	agentLabel: 'Codync',
	icon: icons.Codync.name,
	available: true,
	metaTitle: 'Codync Social Scheduling — Free Multi-Bot Host, ACP & Phone Approvals',
	metaDescription:
		'Run persistent bots on your Mac, PC, or Linux with Claude Code, Codex, or 40+ ACP agents. Pair your iPhone, add openquok-core on your sandbox, queue social drafts, and approve on OpenQuok.',
	hubDescription:
		'Codync is a free Apache-licensed host for named bots and group rooms. Each bot uses your subscription on your computer. Add openquok-core and queue social drafts from phone or desktop. You approve on OpenQuok.',
	keywords: [
		'Codync social media',
		'Codync scheduler',
		'Codync open source',
		'Codync ACP agents',
		'Codync vs MausBot',
		'Codync OpenQuok',
		'openquok-core skill',
		'multi-bot social scheduling',
		'Claude Code Codex Codync',
		'phone approval agent Codync'
	],
	heroTitle: 'Schedule social media from Codync then you approve',
	heroDescription:
		'Codync runs Claude Code, Codex, Cursor, and other ACP agents on your sandbox with logins you already have. Put a scheduling bot beside reviewers in a room or on its own. openquok-core runs on the Mac, PC, Linux host, or cloud computer your bot uses. You review on the calendar or kanban.',
	docsPath: '/docs/agent-setup-guides/codync',
	skillInstallOptions: CODYNC_SKILL_INSTALL_OPTIONS,
	workflowSection: {
		subtitle: 'Bots and rooms',
		title: 'Persistent bots, group rooms, openquok-core',
		description: `Pin a scheduling bot next to research or launch bots. Each bot keeps its own agent, folder, and memory. openquok-core runs where that bot executes commands. ${WORKFLOW_PUBLISH_CHOICE_SENTENCE}`,
		deviceMock: 'desktop',
		deviceMockContent: 'agent-parallel-schedule',
		imageAlt: 'Codync desktop chat scheduling social posts via OpenQuok'
	},
	audienceSubtitle: 'Built for Codync users',
	audienceTitle: 'Who connects Codync to OpenQuok?',
	audienceCards: [
		{
			iconName: icons.Phone.name,
			iconClass: 'text-zinc-400',
			title: 'Phone-first operators',
			description:
				'You pair iPhone to your computer and approve edits or commands from approval cards while away.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Sparkles.name,
			iconClass: 'text-neutral-300',
			title: 'BYO subscription users',
			description:
				'You already pay for Claude, ChatGPT, or other plans. Codync routes each bot through ACP with no paid Codync tier.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CalendarClock.name,
			iconClass: 'text-stone-400',
			title: 'Routine-driven publishers',
			description:
				'You wire morning or webhook routines so a bot queues social drafts before you approve on OpenQuok.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	setupStepsSubtitle: 'How it works',
	setupStepsTitle: 'Five steps,to Codync + OpenQuok',
	setupSteps: [
		{
			id: 1,
			title: '1. Install Codync',
			content:
				'Install the Codync host on the computer where your agents run—macOS, Windows, or Linux. Follow the install steps on codync.dev. Pair your iPhone by scanning the code from the menu bar or desktop app.',
			mediaAlt: 'Codync install and phone pairing',
			deviceMock: 'safari',
			deviceMockContent: 'codync-docs-overview',
			mockUrl: 'codync.dev',
			iconName: icons.Terminal.name
		},
		{
			id: 2,
			title: '2. Create a scheduling bot',
			content:
				'Add a bot with a name, agent, and project folder. Pick Claude Code, Codex, or another ACP agent. Point the folder at media or SKILL files the bot must read.',
			animatedContent: 'llm-models',
			mediaAlt: 'Create a Codync bot with Claude Code or Codex',
			iconName: icons.Bot.name
		},
		{
			id: 3,
			title: '3. Chat, rooms, or routines',
			content:
				'Message the bot from desktop or iPhone. Optional group rooms let specialists hand work back. Routines can run social checks on a schedule or webhook.',
			mediaAlt: 'Codync chat, rooms, and routines for scheduling',
			deviceMock: 'iphone-15-pro',
			deviceMockContent: 'agent-chat-schedule',
			iconName: icons.MessageCircle.name
		},
		{
			id: 4,
			title: '4. Install openquok-core',
			content:
				'Install @openquok/auto-cli on the sandbox where the bot runs shell commands. Add SKILL.md to the bot project folder or ask the bot to fetch it.',
			mediaAlt: 'Install openquok-core and authenticate the OpenQuok CLI',
			deviceMock: 'terminal',
			deviceMockContent: 'openquok-skill-install-codync',
			iconName: icons.OpenQuok.name
		},
		{
			id: 5,
			title: '5. Integrate beside other bots',
			content:
				'Let a reviewer bot sanity-check copy before your scheduling bot calls openquok posts:create. Fallback agents can continue when one plan hits a usage limit.',
			animatedContent: 'agent-integrations',
			mediaAlt: 'Codync multi-bot workflow with OpenQuok',
			iconName: icons.Sparkles.name
		}
	],
	featureSections: [
		{
			subtitle: 'Your sandbox',
			title: 'authenticate on the host computer, then chat from phone or desktop',
			description:
				'Run OAuth device login once on the machine that runs commands for your bot. Pair the phone over Wi-Fi, Tailscale, or the encrypted relay. Ask the bot to draft and schedule without opening another dashboard.',
			deviceMock: 'iphone-15-pro',
			deviceMockContent: 'openquok-login',
			imageAlt: 'Codync iPhone guiding OpenQuok OAuth device login',
			mediaOnRight: true,
			cliCommandsTitle: 'CLI authentication options',
			cliCommands: `# OAuth2 device flow (interactive — opens browser)
openquok auth:login
openquok auth:status`
		},
		{
			subtitle: 'Kanban + smart filters',
			title: 'Review every AI draft, sign off confidently, before it goes live',
			description:
				'Move agent-generated posts from draft to review to scheduled on a kanban board—with the same smart filters as your calendar. Approve quality at scale instead of trusting autopilot.',
			bentoId: 'agent-multi-platform-bulk-scheduling',
			mediaOnRight: false,
			cliCommandsTitle: 'CLI command options',
			cliCommands: `# Draft + human checklist
openquok posts:create -c "…" -s "…" -t draft -i "<uuid>" --note "Check CTA before schedule"

openquok posts:review-todo <post-id> --note "…"
openquok posts:status <post-id> --status draft
openquok posts:status <post-id> -s schedule`
		},
		{
			subtitle: 'Analytics',
			title: 'Ask what worked, see winners, and adapt from chat',
			description:
				'Ask your scheduling bot to pull impressions, likes, comments, and shares for any connected channel. Compare performance and schedule more of what already resonates — without opening the dashboard.',
			deviceMock: 'desktop',
			deviceMockContent: 'agent-parallel-analytics',
			imageAlt: 'Codync chat showing OpenQuok platform and post analytics',
			mediaOnRight: true,
			cliCommandsTitle: 'CLI analytics options',
			cliCommands: `# Platform metrics (followers, impressions, engagement)
openquok analytics:platform <integration-uuid> -d 30

# Per-post insights (likes, comments, shares)
openquok analytics:post <post-id> -d 7`
		}
	],
	opportunitiesPreviewSection: PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION,
	comparisonSection: {
		subtitle: 'comparisons',
		title: 'agent-native scheduling, not another dashboard',
		description:
			'Most social scheduler SaaS keeps you in a browser tab. OpenQuok is built for agents',
		withoutTitle: 'Typical social scheduler SaaS',
		withTitle: 'OpenQuok + Codync',
		points: [
			{
				pain: 'Copy posts between your AI chat and a separate scheduling tool',
				feature: 'Message Codync bots from iPhone or desktop to draft and schedule'
			},
			{
				pain: 'Locked to one model vendor inside the scheduler',
				feature: 'Pick Claude Code, Codex, Cursor, or 40+ ACP agents per bot with BYO plans'
			},
			{
				pain: 'One bot thread with no specialist handoffs',
				feature: 'Use group rooms so reviewers and schedulers read each other’s work'
			},
			{
				pain: 'Surprise shell or file edits on your computer',
				feature: 'Approval cards on iPhone—allow once, always allow, or deny'
			},
			{
				pain: 'Autopilot publishing with no human checkpoint',
				feature: COMPARISON_PUBLISH_CHOICE_FEATURE
			}
		]
	},
	commandReferenceSection: {
		subtitle: 'CLI',
		title: 'Command reference',
		description:
			'Commands from the openquok-core skill — structured JSON on stdout, human-in-the-loop drafts, and workspace media uploads.',
		commands: OPENQUOK_CLI_COMMAND_REFERENCE
	},
	supportedChannelsSection: {
		subtitle: 'Where you chat',
		title: 'iPhone, desktop, and SSH',
		description:
			'Bots stay on the computer or cloud sandbox you configure. Chat from the native iPhone app, desktop window, or terminal UI over SSH:',
		extensionLabel: 'ACP agents, rooms & routines'
	},
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'Codync + OpenQuok, answered',
	faqDescription:
		'What Codync is, Apache licensing, ACP agents, phone approvals, skill install, and how it compares to other agent hosts.',
	faqItems: [
		{
			title: 'What is Codync?',
			description: `Codync is a free, Apache 2.0 host for persistent bots on your Mac, Windows PC, or Linux machine. Each bot is a contact with its own agent, folder, and memory. You chat from desktop or iPhone. See the ${faqLink(publicFaqHref.codyncLanding, 'Codync integration')} and ${faqLink(publicFaqHref.agentSetupGuides, 'agent setup guides')}.`
		},
		{
			title: 'How is Codync agent-agnostic?',
			description: `Codync speaks the Agent Client Protocol so Claude Code, Codex, Cursor, Gemini CLI, Copilot, OpenCode, and dozens more run with logins already on your sandbox—not a single vendor proxy. Each bot picks its own agent and optional fallbacks when usage limits hit. For editor MCP paths see ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup guides')}.`
		},
		{
			title: 'How do Codync rooms and routines help scheduling?',
			description: `Group rooms let several bots answer in one thread while keeping separate sessions. Routines fire on a clock or webhook and drop results as messages—useful for weekday social checks. Ask your scheduling bot to run openquok-core after copy bots finish. See the ${faqLink(publicFaqHref.codyncAgentGuide, 'Codync agent guide')}.`
		},
		{
			title: 'When should I pick Codync over MausBot or Tucano?',
			description: buildAgentHostPickerFaqDescription('codync')
		},
		{
			title: 'How do I install the openquok-core skill on Codync?',
			description: `Install @openquok/auto-cli on the sandbox where the bot runs commands—your laptop, an SSH server, or a Codync Cloud computer on your provider account. Fetch SKILL.md into the bot project folder or ask the bot to install it. See the ${faqLink(publicFaqHref.codyncAgentGuide, 'Codync agent guide')}.`
		},
		{
			title: 'Where do OpenQuok credentials live?',
			description: `The global CLI and auth files stay on the machine that runs commands for your bot—not inside Codync chat exports. Use OAuth device flow or a programmatic opo_ token on that computer. See ${faqLink(publicFaqHref.oauthApps, 'OAuth2 for apps')} and ${faqLink(publicFaqHref.publicApi, 'Public API')} docs.`
		},
		{
			title: 'What can Codync do with OpenQuok?',
			description: `Draft and schedule posts, upload media, configure plugs, and pull analytics across your connected channels. See ${faqLink(publicFaqHref.channels, 'supported channels')} and ${faqLink(publicFaqHref.cliManagingPosts, 'CLI post commands')}; openquok-core returns structured JSON for the bot.`
		},
		buildAgentCloudBrowserVsOpenQuokFaqItem('Codync'),
		{
			title: 'Which social media platforms are supported?',
			description: `Facebook, Instagram, Threads, YouTube, TikTok, LinkedIn, and X are supported today. Connect channels in the OpenQuok web app or follow the ${faqLink(publicFaqHref.socialIntegration, 'channel setup guides')}; see every network on ${faqLink(publicFaqHref.channels, 'Supported channels')}. Bots use integration UUIDs from openquok integrations:list to target the right accounts.`
		},
		{
			title: 'Does Codync publish immediately or wait for approval?',
			description: buildPublishApprovalFaqAnswer('Codync')
		},
		{
			title: 'Is Codync free for commercial use?',
			description: `Codync costs $0 with every feature included and is Apache 2.0 licensed. You still pay agent providers through plans or keys you already use. Optional Codync Cloud uses your own cloud provider account under its billing. Read the license before production social workflows.`
		},
		{
			title: 'Is it free to start?',
			description: `OpenQuok offers a 7-day free trial on ${faqLink(publicFaqHref.pricing, 'Pricing')}. Codync software is free to download; model usage follows your provider plans. Install Codync, add openquok-core, and begin scheduling from chat.`
		}
	]
} satisfies PublicAgentHostLandingPageViewModel;