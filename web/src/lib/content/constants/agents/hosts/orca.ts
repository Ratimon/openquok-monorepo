import { icons } from '$data/icons';

import type { PublicAgentHostLandingPageViewModel } from '$lib/content/constants/agents/types';
import { faqLink, publicFaqHref } from '$lib/content/utils/publicFaqLinks';
import {
	OPENQUOK_CLI_COMMAND_REFERENCE,
	ORCA_SKILL_INSTALL_OPTIONS
} from '$lib/content/constants/agents/cli-command-reference';
import { PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION } from '$lib/content/constants/agents/general';
import {
	buildPublishApprovalFaqAnswer,
	COMPARISON_PUBLISH_CHOICE_FEATURE,
	WORKFLOW_PUBLISH_CHOICE_SENTENCE
} from '$lib/content/constants/schedulingPublishChoice';

export const orcaAgent = {
	pageType: 'agent-host',
	slug: 'orca',
	agentId: 'orca',
	agentLabel: 'Orca',
	icon: icons.Orca.name,
	available: true,
	metaTitle: 'Orca — Parallel Agents, Git Worktrees & Social Scheduling',
	metaDescription:
		'Orca is an open-source agent IDE for Claude Code, Codex, and other coding agents in isolated git worktrees. Install openquok-core, run the CLI from a workspace terminal, and schedule social posts. You approve on OpenQuok.',
	hubDescription:
		'Orca runs parallel coding agents per git worktree. Add openquok-core for your harness, use the workspace terminal, and schedule social posts. You approve on OpenQuok.',
	keywords: [
		'Orca social media',
		'Orca agent IDE scheduler',
		'git worktree social posts',
		'Claude Code OpenQuok',
		'openquok-core skill',
		'Orca Dev.to scheduling',
		'agent development environment LinkedIn',
		'parallel agents social scheduling',
		'Orca CLI posting',
		'OpenQuok Orca integration'
	],
	heroTitle: 'Schedule social media from Orca then you approve',
	heroDescription:
		'Orca is the open-source agent IDE for parallel coding agents. Each task gets its own git worktree, terminal, and chat. Add the openquok-core skill for Claude Code or another harness. The agent drafts and schedules social posts. You review and approve on the calendar or kanban. Use a dedicated worktree for social tasks so parallel coding agents stay on product work.',
	docsPath: '/docs/agent-setup-guides/orca',
	skillInstallOptions: ORCA_SKILL_INSTALL_OPTIONS,
	workflowSection: {
		subtitle: 'Your agent IDE',
		title: 'Fan out agents in Orca, queue posts from the worktree',
		description:
			`Open a worktree for the campaign or client. Install openquok-core there. Ask the agent in chat or terminal to draft and schedule. Orca keeps other workers on their own branches. The skill runs in that workspace shell, finds connected channels, attaches media, and queues posts. ${WORKFLOW_PUBLISH_CHOICE_SENTENCE}`,
		deviceMock: 'desktop',
		deviceMockContent: 'agent-parallel-schedule',
		imageAlt: 'Orca desktop chat scheduling social posts via OpenQuok'
	},
	audienceSubtitle: 'Built for Orca users',
	audienceTitle: 'Who connects Orca to OpenQuok?',
	audienceCards: [
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			iconClass: 'text-cyan-400',
			title: 'Parallel agent developers',
			description:
				'Run Claude Code, Codex, or Grok side by side in isolated worktrees. Schedule launches from the branch you are shipping.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnRobot.name,
			iconClass: 'text-sky-300',
			title: 'BYO harness teams',
			description:
				'You bring your own agent subscription. openquok-core stays CLI-first beside skills and MCP connectors in Orca.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnHouse.name,
			iconClass: 'text-teal-400',
			title: 'Agency and multi-repo teams',
			description:
				'One worktree per client or campaign. Credentials stay scoped while agents handle volume from desktop chat.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	setupStepsSubtitle: 'How it works',
	setupStepsTitle: 'Five steps,to Orca + OpenQuok',
	setupSteps: [
		{
			id: 1,
			title: '1. Install Orca',
			content:
				'Download Orca for macOS, Windows, or Linux from orca.dev/docs/install. Open a git repo as a project and confirm worktrees work on your machine.',
			mediaAlt: 'Orca documentation at orca.dev/docs',
			deviceMock: 'safari',
			deviceMockContent: 'orca-docs-overview',
			mockUrl: 'orca.dev',
			iconName: icons.Terminal.name
		},
		{
			id: 2,
			title: '2. Open a worktree workspace',
			content:
				'Create a workspace from the project — its own branch and directory. Terminals, diffs, browser tabs, and agent chats scope to that worktree.',
			animatedContent: 'llm-models',
			mediaAlt: 'Create an Orca git worktree workspace',
			iconName: icons.Bot.name
		},
		{
			id: 3,
			title: '3. Chat or use the agent terminal',
			content:
				'Start Claude Code, Codex, or another harness in the workspace. Keep scheduling requests in the same worktree session.',
			mediaAlt: 'Orca desktop chat for scheduling requests',
			deviceMock: 'desktop',
			deviceMockContent: 'agent-parallel-schedule',
			iconName: icons.MessageCircle.name
		},
		{
			id: 4,
			title: '4. Install openquok-core skill',
			content:
				'Install the global CLI, then add SKILL.md under ~/.claude/skills or .claude/skills in the worktree so your harness can load it.',
			mediaAlt: 'Install openquok-core skill and authenticate the OpenQuok CLI',
			deviceMock: 'terminal',
			deviceMockContent: 'openquok-skill-install-orca',
			iconName: icons.OpenQuok.name
		},
		{
			id: 5,
			title: '5. Integrate other skills or MCP',
			content:
				'Add Bloom, RevenueCat, or other skills beside openquok-core — optional MCP connectors when you need them, CLI-first for scheduling.',
			animatedContent: 'agent-integrations',
			mediaAlt: 'Agent skills and integrations with OpenQuok',
			iconName: icons.Sparkles.name
		}
	],
	featureSections: [
		{
			subtitle: 'Connect once',
			title: 'authenticate in the worktree, pick your workspace, chat from the IDE securely',
			description:
				'Choose an OpenQuok workspace, connect with OAuth2 — approve in your browser, and credentials stay on the machine that runs Orca. Ask the agent in chat to draft and schedule without opening another app.',
			deviceMock: 'iphone-15-pro',
			deviceMockContent: 'openquok-login',
			imageAlt: 'Orca chat guiding OpenQuok OAuth device login and workspace authorization',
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
				'Ask the agent in Orca to pull impressions, likes, comments, and shares for any connected channel. Compare performance and schedule more of what already resonates — without opening the dashboard.',
			deviceMock: 'desktop',
			deviceMockContent: 'agent-parallel-analytics',
			imageAlt: 'Orca desktop chat showing OpenQuok platform and post analytics',
			mediaOnRight: true,
			cliCommandsTitle: 'CLI analytics options',
			cliCommands: `# Platform metrics (followers, impressions, engagement)
openquok analytics:platform <integration-uuid> -d 30

# Per-post insights (likes, comments, shares)
openquok analytics:post <post-id> -d 7`
		},
		{
			subtitle: 'Scale what works',
			title: 'when a format hits, scale with more worktrees and parallel agents',
			description:
				'Spot a winner in analytics, then cut another worktree for the next client while a second agent session queues the next wave — credentials, channels, and context stay isolated as you scale.',
			parallelMocks: [
				{
					deviceMock: 'desktop',
					deviceMockContent: 'agent-parallel-schedule',
					imageAlt: 'First Orca session scheduling posts in parallel'
				},
				{
					deviceMock: 'desktop',
					deviceMockContent: 'agent-parallel-analytics',
					imageAlt: 'Second Orca session pulling live analytics concurrently'
				},
				{
					deviceMock: 'desktop',
					deviceMockContent: 'agent-parallel-schedule',
					imageAlt: 'Orca desktop chat scheduling while another session runs analytics'
				}
			],
			mediaOnRight: false,
			cliCommandsTitle: 'Parallel CLI sessions',
			cliCommands: `# Workspace A — launch (client brand)
openquok posts:create -c "…" -s "…" -t draft -i "<uuid>"
openquok posts:status <post-id> -s schedule

# Workspace B — another client (isolated credentials)
openquok posts:list --status draft

# Same workspace — metrics in parallel
openquok analytics:platform <integration-uuid> -d 7
openquok analytics:post <post-id> -d 30`
		}
	],
	opportunitiesPreviewSection: PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION,
	comparisonSection: {
		subtitle: 'comparisons',
		title: 'agent-native scheduling, not another dashboard',
		description:
			'Most social scheduler SaaS keeps you in a browser tab. OpenQuok is built for agents',
		withoutTitle: 'Typical social scheduler SaaS',
		withTitle: 'OpenQuok + Orca',
		points: [
			{
				pain: 'Copy posts between your AI chat and a separate scheduling tool',
				feature: 'Ask the agent in Orca to draft and schedule from the worktree'
			},
			{
				pain: 'Siloed API keys and workflows that do not compose with your agent stack',
				feature: 'Credentials stay on the machine that runs Orca — workspace isolated'
			},
			{
				pain: 'Always-on integrations that bloat agent context',
				feature: 'Skills load on demand from ~/.claude/skills or the worktree .claude/skills folder'
			},
			{
				pain: "Locked to one vendor's models or automation layer",
				feature: 'CLI-first openquok-core works beside any harness Orca already runs'
			},
			{
				pain: 'One branch mixing every experiment as you add channels and parallel sessions',
				feature:
					'Git worktrees isolate each line of work — merge the good branch, delete the rest'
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
		subtitle: 'Where you work',
		title: 'Worktrees, terminals, and agent chat',
		description:
			'Orca scopes files, diffs, terminals, and agent sessions to the active git worktree — then invoke openquok-core like any other skill:',
		extensionLabel: 'Optional MCP connectors'
	},
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'Orca + OpenQuok, answered',
	faqDescription:
		'What Orca is, how to install openquok-core for your harness, worktree credentials, human approval, and why CLI beats MCP-only for scheduling.',
	faqItems: [
		{
			title: 'What is Orca?',
			description: `Orca is an open-source agent development environment. You run Claude Code, Codex, Gemini CLI, and other coding agents side by side in isolated git worktrees. See ${faqLink(publicFaqHref.orcaLanding, 'Orca integration')} and ${faqLink(publicFaqHref.agentSetupGuides, 'agent setup guides')}.`
		},
		{
			title: 'How does Orca relate to Claude Code and Codex?',
			description: `Orca orchestrates harnesses you already pay for. It owns worktrees, review UI, browser tabs, and remote hosts. Install openquok-core where your harness discovers skills, then chat from Orca. For MCP-only editor flows see ${faqLink(publicFaqHref.claudeCodeLanding, 'Claude Code')} or ${faqLink(publicFaqHref.cursorLanding, 'Cursor')}. Many teams use both.`
		},
		{
			title: 'How do I install the openquok-core skill in Orca?',
			description: `Install @openquok/auto-cli in the worktree, add openquok-core under ~/.claude/skills or .claude/skills/, and authenticate once. See the ${faqLink(publicFaqHref.orcaAgentGuide, 'Orca agent guide')}.`
		},
		{
			title: 'Where do OpenQuok credentials live?',
			description: `The global CLI and auth files live on the machine that runs Orca — the same environment as worktree terminals. Your OpenQuok workspace tokens never need to be pasted into chat; use OAuth device flow or a programmatic opo_ token on that computer. See ${faqLink(publicFaqHref.oauthApps, 'OAuth2 for apps')} and ${faqLink(publicFaqHref.publicApi, 'Public API')} docs for token setup.`
		},
		{
			title: 'What can Orca do with OpenQuok?',
			description: `Draft and schedule posts, upload media, configure plugs, and pull analytics across your connected channels. See ${faqLink(publicFaqHref.channels, 'supported channels')} and ${faqLink(publicFaqHref.cliManagingPosts, 'CLI post commands')}; openquok-core returns structured JSON for the agent.`
		},
		{
			title: 'Which social media platforms are supported?',
			description: `Facebook, Instagram, Threads, YouTube, TikTok, LinkedIn, and X are supported today. Connect channels in the OpenQuok web app or follow the ${faqLink(publicFaqHref.socialIntegration, 'channel setup guides')}; see every network on ${faqLink(publicFaqHref.channels, 'Supported channels')}. Orca uses integration UUIDs from openquok integrations:list to target the right accounts.`
		},
		{
			title: 'Does Orca publish immediately or wait for approval?',
			description: buildPublishApprovalFaqAnswer('Orca')
		},
		{
			title: 'Why use Orca with CLI instead of MCP-only?',
			description: `openquok-core runs in the worktree shell for repeatable scheduling. MCP fits ad hoc tool calls in the IDE — see ${faqLink(publicFaqHref.mcpSetupGuides, 'MCP setup')}. Orca bots can also use MCP connectors for Slack and Linear; scheduling still benefits from the CLI skill.`
		},
		{
			title: 'How is Orca different from ThinkRail?',
			description: `${faqLink(publicFaqHref.thinkrailLanding, 'ThinkRail')} is a worktree IDE for the pi coding agent. Orca targets parallel Claude Code, Codex, and other harnesses with bots and a mobile companion. Both use openquok-core in the worktree shell. Pick the IDE that matches your agent stack.`
		},
		{
			title: 'Why pair Orca with OpenQuok for social posts?',
			description:
				'Orca runs many agents in parallel. Each task can use its own git worktree. Put social scheduling in one worktree and install openquok-core there. The harness drafts and queues posts. You approve on OpenQuok before publish. Your main coding worktrees stay focused on code.'
		},
		{
			title: 'How do Orca Bots relate to OpenQuok?',
			description:
				'Orca Bots take jobs from tools such as Slack or Linear. They run on your harness and subscription. OpenQuok does not replace Orca Bots. Use openquok-core when the bot or agent should list channels, queue drafts, or read analytics. Nothing goes live until you approve in your OpenQuok workspace.'
		},
		{
			title: 'Does OpenQuok affect my Orca or harness token usage?',
			description: `OpenQuok billing is separate from Orca and from your Claude, Codex, or other harness plans. Orca shows usage for harnesses you connect. openquok-core runs shell commands and returns JSON. Keep scheduling in a small worktree so you do not load long channel lists into every agent session. See ${faqLink(publicFaqHref.pricing, 'Pricing')} for OpenQuok plans.`
		},
		{
			title: 'Is it free to start?',
			description: `OpenQuok offers a 7-day free trial for scheduling on ${faqLink(publicFaqHref.pricing, 'Pricing')}. Orca is open source under MIT; you bring your own agent subscriptions. Install Orca, add openquok-core, and begin scheduling from a worktree chat.`
		}
	]
} satisfies PublicAgentHostLandingPageViewModel;