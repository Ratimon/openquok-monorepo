import type { AudienceCard } from '$lib/ui/templates/WhoIsFor.svelte';
import { icons } from '$data/icons';

import type { PublicAgentChannelHubLinkViewModel } from '$lib/content/constants/agents/channels/types';
import type { PublicFaqItem } from '$lib/content/constants/faq';
import { buildAgentHostPickerFaqDescription } from '$lib/content/constants/agents/decision-scenarios';
import {
	audienceTailoredCardByHostSlug,
	audienceTailoredCardByMcpSlug
} from '$lib/content/constants/agents/ecosystems/audienceTailoredCards';
import {
	appendOfficialApiAgentChannelAudienceCard,
	appendOfficialApiAgentHostAudienceCard,
	getAgentLabelForHostSlug
} from '$lib/content/constants/agents/officialApiAudience';
import {
	buildPublicAgentChannelSiblingGridHubDescription,
	buildPublicAgentChannelSiblingGridHubTitle
} from '$lib/content/utils/buildPublicChannelSiblingGridCopy';
import {
	buildAgentFaqLinks,
	faqLink,
	publicFaqHref
} from '$lib/content/utils/publicFaqLinks';

export type AgentHostEcosystemId =
	| 'meta-consumer'
	| 'openai-personal-agents'
	| 'xai-grok'
	| 'google-gemini'
	| 'anthropic-claude';

export type AgentHostEcosystem = {
	id: AgentHostEcosystemId;
	firstClassChannelSlugs: readonly string[];
	relatedAgentSlugs: readonly string[];
	relatedMcpSlugs: readonly string[];
};

const CARD_CONTAINER_CLASS = 'h-full min-h-[18rem]';

/** Hub grid badge for ecosystem first-class channels. */
export const AGENT_HOST_FIRST_CLASS_CHANNEL_BADGE = 'First-class';


const ECOSYSTEM_PROFILES: Record<AgentHostEcosystemId, AgentHostEcosystem> = {
	'meta-consumer': {
		id: 'meta-consumer',
		firstClassChannelSlugs: ['facebook', 'instagram', 'threads'],
		relatedAgentSlugs: ['meta-muse'],
		relatedMcpSlugs: ['muse-code']
	},
	'openai-personal-agents': {
		id: 'openai-personal-agents',
		firstClassChannelSlugs: [],
		relatedAgentSlugs: ['dots', 'openclaw'],
		relatedMcpSlugs: ['chatgpt']
	},
	'xai-grok': {
		id: 'xai-grok',
		firstClassChannelSlugs: ['x'],
		relatedAgentSlugs: [],
		relatedMcpSlugs: ['grok-build', 'cursor']
	},
	'google-gemini': {
		id: 'google-gemini',
		firstClassChannelSlugs: ['youtube'],
		relatedAgentSlugs: ['gemini'],
		relatedMcpSlugs: ['android-studio', 'antigravity-cli']
	},
	'anthropic-claude': {
		id: 'anthropic-claude',
		firstClassChannelSlugs: [],
		relatedAgentSlugs: ['claude-duet'],
		relatedMcpSlugs: ['claude-code', 'claude-cowork']
	}
};

/** Host slug → ecosystem id for vendor-aligned copy and grid ordering. */
export const AGENT_HOST_ECOSYSTEM_BY_SLUG: Readonly<Record<string, AgentHostEcosystemId>> = {
	openclaw: 'openai-personal-agents',
	dots: 'openai-personal-agents',
	'meta-muse': 'meta-consumer',
	'grok-bot': 'xai-grok',
	gemini: 'google-gemini',
	'claude-duet': 'anthropic-claude'
};

/** MCP client slug → ecosystem id for WhoIsFor / first-class channel copy. */
export const MCP_CLIENT_ECOSYSTEM_BY_SLUG: Readonly<Record<string, AgentHostEcosystemId>> = {
	'muse-code': 'meta-consumer',
	'grok-build': 'xai-grok',
	cursor: 'xai-grok',
	'antigravity-cli': 'google-gemini',
	'android-studio': 'google-gemini',
	'claude-code': 'anthropic-claude',
	'claude-cowork': 'anthropic-claude'
};

function normalizeHostSlug(slug: string): string {
	return slug.trim().toLowerCase();
}

export function getAgentHostEcosystemId(hostSlug: string): AgentHostEcosystemId | undefined {
	return AGENT_HOST_ECOSYSTEM_BY_SLUG[normalizeHostSlug(hostSlug)];
}

export function getMcpClientEcosystemId(mcpSlug: string): AgentHostEcosystemId | undefined {
	return MCP_CLIENT_ECOSYSTEM_BY_SLUG[normalizeHostSlug(mcpSlug)];
}

function getLandingEcosystemId(slug: string): AgentHostEcosystemId | undefined {
	const key = normalizeHostSlug(slug);
	return AGENT_HOST_ECOSYSTEM_BY_SLUG[key] ?? MCP_CLIENT_ECOSYSTEM_BY_SLUG[key];
}

export function getAgentHostEcosystem(hostSlug: string): AgentHostEcosystem | undefined {
	const id = getLandingEcosystemId(hostSlug);
	return id ? ECOSYSTEM_PROFILES[id] : undefined;
}

function appendAudienceTailoredCard(
	baseCards: readonly AudienceCard[],
	tailored: AudienceCard | undefined
): AudienceCard[] {
	if (!tailored) return [...baseCards];
	if (baseCards.some((card) => card.title === tailored.title)) return [...baseCards];
	return [...baseCards, tailored];
}

function customizeEcosystemAudienceCardForAgentChannel(
	base: AudienceCard,
	surfaceSlug: string,
	channelSlug: string,
	platformLabel: string,
	agentLabel: string
): AudienceCard {
	if (isFirstClassChannelForHost(surfaceSlug, channelSlug)) {
		return base;
	}
	const label = platformLabel.trim();
	const agent = agentLabel.trim();
	if (label.length === 0 || agent.length === 0) {
		return base;
	}
	const ecosystemId = getLandingEcosystemId(surfaceSlug);
	if (ecosystemId === 'meta-consumer') {
		return {
			...base,
			description: `Facebook, Instagram, and Threads are first-class. Queue ${label} and Meta in one workspace. Message ${agent} to draft.`
		};
	}
	if (ecosystemId === 'xai-grok') {
		return {
			...base,
			description: `X is first-class. Queue ${label} and X in one workspace. Message ${agent} to draft.`
		};
	}
	if (ecosystemId === 'google-gemini') {
		return {
			...base,
			description: `YouTube is Gemini-first. Queue ${label} and YouTube in one workspace. Message ${agent} to draft.`
		};
	}
	return base;
}

function buildEcosystemAudienceCardForAgentChannel(
	surfaceSlug: string,
	channelSlug: string,
	platformLabel: string,
	agentLabel: string,
	tailoredBySlug: Readonly<Record<string, AudienceCard>>
): AudienceCard | undefined {
	const base = tailoredBySlug[normalizeHostSlug(surfaceSlug)];
	if (!base) return undefined;
	return customizeEcosystemAudienceCardForAgentChannel(
		base,
		surfaceSlug,
		channelSlug,
		platformLabel,
		agentLabel
	);
}

function appendEcosystemAudienceCardForAgentChannel(
	baseCards: readonly AudienceCard[],
	surfaceSlug: string,
	channelSlug: string,
	platformLabel: string,
	agentLabel: string,
	tailoredBySlug: Readonly<Record<string, AudienceCard>>
): AudienceCard[] {
	return appendAudienceTailoredCard(
		baseCards,
		buildEcosystemAudienceCardForAgentChannel(
			surfaceSlug,
			channelSlug,
			platformLabel,
			agentLabel,
			tailoredBySlug
		)
	);
}

/** Ecosystem fourth card, then shared official-API safety card for registered agent hosts. */
export function resolveAgentHostAudienceCards(
	baseCards: readonly AudienceCard[],
	hostSlug: string
): AudienceCard[] {
	const slug = normalizeHostSlug(hostSlug);
	const withOfficialApi = appendOfficialApiAgentHostAudienceCard(
		baseCards,
		slug,
		getAgentLabelForHostSlug(slug)
	);
	return appendAudienceTailoredCard(
		withOfficialApi,
		audienceTailoredCardByHostSlug[slug]
	);
}

/** Append optional fourth WhoIsFor card when the MCP client maps to an ecosystem profile. */
export function resolveMcpClientAudienceCards(
	baseCards: readonly AudienceCard[],
	mcpSlug: string
): AudienceCard[] {
	return appendAudienceTailoredCard(
		baseCards,
		audienceTailoredCardByMcpSlug[normalizeHostSlug(mcpSlug)]
	);
}

function metaConsumerContrastFaqDescription(): string {
	return `${faqLink(publicFaqHref.metaMuseLanding, 'Meta Muse')} is Meta’s consumer personal agent on muse.ai and WhatsApp with Muse Secure VM. ${faqLink(publicFaqHref.museCodeLanding, 'Muse Code')} is the developer MCP client on dev.meta.ai. They are separate apps and subscriptions. Use the matching OpenQuok setup guide for each product.`;
}

function metaOwnedFirstClassChannelFaqDescription(agentSlug: string, docsPath: string, agentLabel: string): string {
	const links = buildAgentFaqLinks(agentSlug, docsPath);
	const fb = faqLink(links.agentChannel('facebook'), 'Facebook');
	const ig = faqLink(links.agentChannel('instagram'), 'Instagram');
	const threads = faqLink(links.agentChannel('threads'), 'Threads');
	return `Facebook, Instagram, and Threads are first-class ${agentLabel} channels on OpenQuok. Start with ${fb}, ${ig}, or ${threads}, then add other networks from the same workspace.`;
}

function anthropicClaudeSurfaceCompareFaqDescription(): string {
	const claudeDuet = faqLink(publicFaqHref.claudeDuetLanding, 'Claude Duet');
	const claudeCode = faqLink(publicFaqHref.claudeCodeLanding, 'Claude Code');
	const claudeCowork = faqLink(publicFaqHref.claudeCoworkLanding, 'Claude Cowork');
	return `${claudeDuet} is Anthropic’s proactive agent on iOS, Android, and claude.ai — morning briefs, background tasks on a virtual machine, and skills from your Claude account. ${claudeCode} is the terminal coding agent with claude mcp add. ${claudeCowork} is the desktop cowork surface with custom connectors. Same OpenQuok workspace and approval flow. Pick Claude Duet for mobile-first proactive work. Pick Claude Code when the shell is home. Pick Claude Cowork for desktop cowork sessions.`;
}

function googleGeminiSurfaceCompareFaqDescription(): string {
	const geminiTask = faqLink(publicFaqHref.geminiLanding, 'Gemini Task');
	const androidStudio = faqLink(publicFaqHref.androidStudioLanding, 'Android Studio');
	const antigravity = faqLink(publicFaqHref.antigravityCliLanding, 'Antigravity CLI');
	return `${geminiTask} is the personal agent in the Gemini app — Task threads, skills, schedules, and Connected Apps (MCP). ${androidStudio} is Gemini in Agent mode inside the Android IDE. ${antigravity} is Gemini’s terminal agent with ~/.gemini/config/mcp_config.json. Same OpenQuok workspace and approval flow. Pick Gemini Task for Workspace-native agent work. Pick Android Studio for mobile IDE sessions. Pick Antigravity CLI when the terminal is home base.`;
}

function googleGeminiFirstClassChannelFaqDescription(
	agentSlug: string,
	docsPath: string,
	agentLabel: string
): string {
	const links = buildAgentFaqLinks(agentSlug, docsPath);
	const yt = faqLink(links.agentChannel('youtube'), 'YouTube');
	return `${agentLabel} on OpenQuok is Gemini-first. ${yt} is a first-class example for video and Shorts — start there when you publish to Google’s networks, then add other channels from the same workspace.`;
}

function xaiGrokSurfaceCompareFaqDescription(): string {
	const grokBot = faqLink(publicFaqHref.grokBotLanding, 'Grok Bot');
	const grokBuild = faqLink(publicFaqHref.grokBuildLanding, 'Grok Build');
	const cursor = faqLink(publicFaqHref.cursorLanding, 'Cursor');
	return `${grokBot} is an always-on teammate on xAI’s cloud computer. You message it from desktop or iOS. In late 2026, xAI unifies Cursor coding products under ${grokBuild}. ${grokBuild} is the terminal TUI over MCP in the shell. ${cursor} is the desktop app path: connect OpenQuok over MCP in Agent and Composer via .cursor/mcp.json. Same workspace and approval flow. Pick Grok Bot for messaging-first volume. Pick Grok Build for the TUI. Pick the Cursor landing when the desktop app is home.`;
}

function xFirstClassChannelFaqDescription(agentSlug: string, docsPath: string, agentLabel: string): string {
	const xChannel = faqLink(buildAgentFaqLinks(agentSlug, docsPath).agentChannel('x'), 'X');
	return `${xChannel} is first-class for ${agentLabel} on OpenQuok. Connect other networks when your workflow needs them.`;
}

function buildOpenAiPersonalAgentsFaqItems(_hostSlug: string): PublicFaqItem[] {
	return [];
}

/** Tailored FAQ rows for ecosystem hosts — merge on the host VM without duplicating titles. */
export function buildAgentHostEcosystemFaqItems(hostSlug: string): PublicFaqItem[] {
	const slug = normalizeHostSlug(hostSlug);
	const ecosystemId = getAgentHostEcosystemId(slug);
	if (!ecosystemId) return [];

	if (ecosystemId === 'meta-consumer' && slug === 'meta-muse') {
		return [
			{
				title: 'How is Meta Muse different from Muse Code?',
				description: metaConsumerContrastFaqDescription()
			},
			{
				title: 'Which channels are first-class for Meta Muse?',
				description: metaOwnedFirstClassChannelFaqDescription(
					'meta-muse',
					'/docs/agent-setup-guides/meta-muse',
					'Meta Muse'
				)
			}
		];
	}

	if (ecosystemId === 'openai-personal-agents') {
		return buildOpenAiPersonalAgentsFaqItems(slug);
	}

	if (ecosystemId === 'anthropic-claude' && slug === 'claude-duet') {
		return [
			{
				title: 'How is Claude Duet different from Claude Code or Claude Cowork?',
				description: anthropicClaudeSurfaceCompareFaqDescription()
			},
			{
				title: 'How does Claude Duet compare to Grok Bot or Dots?',
				description: buildAgentHostPickerFaqDescription('claude-duet')
			}
		];
	}

	if (ecosystemId === 'google-gemini' && slug === 'gemini') {
		return [
			{
				title: 'How is Gemini Task different from Android Studio or Antigravity CLI?',
				description: googleGeminiSurfaceCompareFaqDescription()
			},
			{
				title: 'Which channels are Gemini-first on Gemini Task?',
				description: googleGeminiFirstClassChannelFaqDescription(
					'gemini',
					'/docs/agent-setup-guides/gemini',
					'Gemini Task'
				)
			}
		];
	}

	if (ecosystemId === 'xai-grok' && slug === 'grok-bot') {
		return [
			{
				title: 'How is Grok Bot different from Grok Build or Cursor?',
				description: xaiGrokSurfaceCompareFaqDescription()
			},
			{
				title: 'Which channel is first-class for Grok Bot?',
				description: `${xFirstClassChannelFaqDescription('grok-bot', '/docs/agent-setup-guides/grok-bot', 'Grok Bot')} Grok Bot runs on xAI’s cloud computer with many named Bots.`
			},
			{
				title: 'How does Grok Bot compare to OpenClaw or Dots?',
				description: buildAgentHostPickerFaqDescription('grok-bot')
			},
			{
				title: 'How do I run a Grok Bot second-brain social workflow?',
				description: `Use Notion or Obsidian for product context, Virlo for trend scans, openquok-core for drafts, and Grok Bot routines for scheduled runs. The ${faqLink(publicFaqHref.blogGrokBotSecondBrain, 'Grok Bot second brain full guide')} includes four paste prompts and calendar approval steps.`
			}
		];
	}

	return [];
}

/** Tailored FAQ rows for ecosystem MCP clients — merge on the MCP VM without duplicating titles. */
export function buildMcpClientEcosystemFaqItems(mcpSlug: string): PublicFaqItem[] {
	const slug = normalizeHostSlug(mcpSlug);

	if (slug === 'muse-code') {
		return [
			{
				title: 'How is Muse Code different from Meta Muse?',
				description: metaConsumerContrastFaqDescription()
			},
			{
				title: 'Which channels are first-class for Muse Code?',
				description: metaOwnedFirstClassChannelFaqDescription(
					'muse-code',
					'/docs/mcp-setup-guides/muse-code',
					'Muse Code'
				)
			}
		];
	}

	if (slug === 'grok-build') {
		return [
			{
				title: 'How is Grok Build different from Grok Bot or Cursor?',
				description: xaiGrokSurfaceCompareFaqDescription()
			},
			{
				title: 'Which channel is first-class for Grok Build?',
				description: xFirstClassChannelFaqDescription(
					'grok-build',
					'/docs/mcp-setup-guides/grok-build',
					'Grok Build'
				)
			}
		];
	}

	if (slug === 'cursor') {
		return [
			{
				title: 'How is Cursor different from Grok Bot or Grok Build?',
				description: xaiGrokSurfaceCompareFaqDescription()
			}
		];
	}

	if (slug === 'android-studio') {
		return [
			{
				title: 'How is Android Studio different from Antigravity CLI?',
				description: googleGeminiSurfaceCompareFaqDescription()
			},
			{
				title: 'Which channels are Gemini-first on Android Studio?',
				description: googleGeminiFirstClassChannelFaqDescription(
					'android-studio',
					'/docs/mcp-setup-guides/android-studio',
					'Android Studio'
				)
			}
		];
	}

	if (slug === 'claude-code') {
		return [
			{
				title: 'How is Claude Code different from Claude Duet or Claude Cowork?',
				description: anthropicClaudeSurfaceCompareFaqDescription()
			}
		];
	}

	if (slug === 'claude-cowork') {
		return [
			{
				title: 'How is Claude Cowork different from Claude Duet or Claude Code?',
				description: anthropicClaudeSurfaceCompareFaqDescription()
			}
		];
	}

	if (slug === 'antigravity-cli') {
		return [
			{
				title: 'How is Antigravity CLI different from Android Studio?',
				description: googleGeminiSurfaceCompareFaqDescription()
			},
			{
				title: 'Which channels are Gemini-first on Antigravity CLI?',
				description: googleGeminiFirstClassChannelFaqDescription(
					'antigravity-cli',
					'/docs/mcp-setup-guides/antigravity-cli',
					'Antigravity CLI'
				)
			}
		];
	}

	return [];
}

export function isFirstClassChannelForHost(hostSlug: string, channelSlug: string): boolean {
	const id = getLandingEcosystemId(hostSlug);
	const ecosystem = id ? ECOSYSTEM_PROFILES[id] : undefined;
	if (!ecosystem) return false;
	const channel = channelSlug.trim().toLowerCase();
	return ecosystem.firstClassChannelSlugs.includes(channel);
}

function firstClassChannelAudienceHook(hostSlug: string, platformLabel: string): string {
	const slug = normalizeHostSlug(hostSlug);
	const ecosystemId = getLandingEcosystemId(slug);
	if (ecosystemId === 'meta-consumer') {
		if (slug === 'muse-code') {
			return `${platformLabel} is first-class for Muse Code. Official Meta APIs after connect.`;
		}
		return `${platformLabel} is first-class for Meta Muse. Official Meta APIs after connect.`;
	}
	if (ecosystemId === 'xai-grok') {
		if (slug === 'grok-build') {
			return `${platformLabel} is first-class for Grok Build. Official X APIs on OpenQuok.`;
		}
		return `${platformLabel} is first-class for Grok Bot. Official X APIs on OpenQuok.`;
	}
	if (ecosystemId === 'google-gemini') {
		const lead =
			slug === 'gemini'
				? 'Gemini-first for Gemini Task'
				: slug === 'antigravity-cli'
					? 'Gemini-first for Antigravity CLI'
					: 'Gemini-first for Android Studio';
		return `${platformLabel} is ${lead}. Official YouTube APIs after connect.`;
	}
	return `${platformLabel} is first-class here. Official APIs after connect.`;
}

function applyFirstClassAudienceHook(
	cards: readonly AudienceCard[],
	surfaceSlug: string,
	channelSlug: string,
	platformLabel: string
): AudienceCard[] {
	if (!isFirstClassChannelForHost(surfaceSlug, channelSlug) || cards.length === 0) {
		return [...cards];
	}

	const hook = firstClassChannelAudienceHook(surfaceSlug, platformLabel);
	const [first, ...rest] = cards;
	return [
		{
			...first,
			description: `${first.description.trim().replace(/\.$/, '')}. ${hook}`
		},
		...rest
	];
}

export const MAX_AGENT_CHANNEL_AUDIENCE_CARDS = 6;

export type ResolveAgentChannelAudienceCardsOptions = {
	agentLabel?: string;
	/** Skip official-API card on directory / non-API channel landings. */
	skipOfficialApi?: boolean;
};

/** WhoIsFor on agent × channel pages: channel official-API card, ecosystem card, first-class hook on card 0. */
export function resolveAgentChannelAudienceCards(
	baseCards: readonly AudienceCard[],
	hostSlug: string,
	channelSlug: string,
	platformLabel: string,
	options?: ResolveAgentChannelAudienceCardsOptions
): AudienceCard[] {
	const slug = normalizeHostSlug(hostSlug);
	const agentLabel = options?.agentLabel ?? getAgentLabelForHostSlug(slug) ?? 'your agent';
	let cards = appendEcosystemAudienceCardForAgentChannel(
		baseCards,
		hostSlug,
		channelSlug,
		platformLabel,
		agentLabel,
		audienceTailoredCardByHostSlug
	);
	if (
		!options?.skipOfficialApi &&
		!isFirstClassChannelForHost(hostSlug, channelSlug)
	) {
		cards = appendOfficialApiAgentChannelAudienceCard(
			cards,
			channelSlug,
			platformLabel,
			agentLabel
		);
	}
	const withFirstClass = applyFirstClassAudienceHook(cards, hostSlug, channelSlug, platformLabel);
	if (withFirstClass.length <= MAX_AGENT_CHANNEL_AUDIENCE_CARDS) {
		return withFirstClass;
	}
	return withFirstClass.slice(0, MAX_AGENT_CHANNEL_AUDIENCE_CARDS);
}

/** WhoIsFor on MCP × channel pages: client ecosystem card plus first-class hook on card 0. */
export function resolveMcpChannelAudienceCards(
	baseCards: readonly AudienceCard[],
	mcpSlug: string,
	channelSlug: string,
	platformLabel: string,
	agentLabel?: string
): AudienceCard[] {
	const slug = normalizeHostSlug(mcpSlug);
	const label = agentLabel?.trim() || getAgentLabelForHostSlug(slug) || 'your agent';
	const cards = appendEcosystemAudienceCardForAgentChannel(
		baseCards,
		mcpSlug,
		channelSlug,
		platformLabel,
		label,
		audienceTailoredCardByMcpSlug
	);
	const withFirstClass = applyFirstClassAudienceHook(cards, mcpSlug, channelSlug, platformLabel);
	if (withFirstClass.length <= MAX_AGENT_CHANNEL_AUDIENCE_CARDS) {
		return withFirstClass;
	}
	return withFirstClass.slice(0, MAX_AGENT_CHANNEL_AUDIENCE_CARDS);
}

/** Up to one channel-tailored ecosystem FAQ (host landing FAQs are merged separately on the base VM). */
export function buildAgentChannelEcosystemFaqItems(params: {
	hostSlug: string;
	channelSlug: string;
	platformLabel: string;
	agentLabel: string;
}): PublicFaqItem[] {
	const { hostSlug, channelSlug, platformLabel, agentLabel } = params;
	const slug = normalizeHostSlug(hostSlug);
	const ecosystemId = getAgentHostEcosystemId(slug);
	if (!ecosystemId) return [];

	if (slug === 'claude-duet' && channelSlug === 'youtube') {
		return [
			{
				title: 'How do I run a faceless YouTube channel with Claude?',
				description: `Use Claude Duet (or ${faqLink(publicFaqHref.claudeCodeLanding, 'Claude Code')} / ${faqLink(publicFaqHref.claudeCoworkLanding, 'Claude Cowork')}) for scripts and local render skills, then queue approved MP4s through OpenQuok. The ${faqLink(publicFaqHref.blogClaudeFacelessYoutube, 'Claude faceless YouTube guide')} covers mini docs, explainers, animation, and cross-posting to Facebook and TikTok.`
			}
		];
	}

	if (isFirstClassChannelForHost(slug, channelSlug)) {
		const agentLinks = buildAgentFaqLinks(slug, `/docs/agent-setup-guides/${slug}`);
		const channelLanding = faqLink(
			agentLinks.agentChannel(channelSlug),
			`${platformLabel} channel landing`
		);
		const extraGuideLink =
			slug === 'grok-bot'
				? ` For the full second-brain workflow with prompts, see the ${faqLink(publicFaqHref.blogGrokBotSecondBrain, 'Grok Bot second brain full guide')}.`
				: channelSlug === 'youtube' && getAgentHostEcosystemId(slug) === 'google-gemini'
					? ` For faceless mini docs, explainers, and animation workflows, see the ${faqLink(publicFaqHref.blogClaudeFacelessYoutube, 'Claude faceless YouTube guide')}.`
					: '';
		return [
			{
				title: `Is ${platformLabel} first-class for ${agentLabel}?`,
				description: `Yes. ${platformLabel} is a first-class ${agentLabel} channel on OpenQuok. Open the ${channelLanding} for setup steps, CLI examples, and channel FAQs.${extraGuideLink}`
			}
		];
	}

	return [];
}

/** Non-messaging-gateway hosts: platform-focused hero lead (messaging hosts keep the Telegram/WhatsApp template). */
export function buildAgentChannelEcosystemHeroDescription(params: {
	hostSlug: string;
	agentLabel: string;
	platformLabel: string;
}): string {
	const slug = normalizeHostSlug(params.hostSlug);
	const { agentLabel, platformLabel } = params;
	const ecosystemId = getAgentHostEcosystemId(slug);

	if (ecosystemId === 'meta-consumer') {
		return `Message ${agentLabel} from muse.ai or WhatsApp. Connect OpenQuok for ${platformLabel} with a custom connector or openquok-core in Muse Secure VM. You review and approve on the calendar or kanban.`;
	}

	if (ecosystemId === 'openai-personal-agents' && slug === 'dots') {
		return `Message your dot from ChatGPT, Slack, or Microsoft Teams. Add openquok-core so it drafts and schedules ${platformLabel} posts while you review on the calendar or kanban.`;
	}

	if (ecosystemId === 'anthropic-claude' && slug === 'claude-duet') {
		return `Message Claude Duet from iOS, Android, or claude.ai. Add openquok-core on its virtual machine so it drafts and schedules ${platformLabel} posts while you review on the calendar or kanban.`;
	}

	if (ecosystemId === 'xai-grok') {
		return `Message ${agentLabel} from the macOS, Windows, or iOS app. Add openquok-core on its cloud computer so it drafts and schedules ${platformLabel} posts while you review and approve on the calendar or kanban.`;
	}

	return `Use ${agentLabel} with openquok-core to draft and schedule ${platformLabel} posts. You review and approve on the calendar or kanban.`;
}

/** Stable-sort hub channel links: ecosystem first-class slugs first, then catalog order. */
export function sortAgentChannelHubLinks(
	links: readonly PublicAgentChannelHubLinkViewModel[],
	hostSlug: string
): PublicAgentChannelHubLinkViewModel[] {
	const id = getLandingEcosystemId(hostSlug);
	const ecosystem = id ? ECOSYSTEM_PROFILES[id] : undefined;
	if (!ecosystem || ecosystem.firstClassChannelSlugs.length === 0) {
		return [...links];
	}

	const priority = new Map(
		ecosystem.firstClassChannelSlugs.map((slug, index) => [slug, index])
	);

	return [...links].sort((a, b) => {
		const aRank = priority.get(a.slug) ?? Number.POSITIVE_INFINITY;
		const bRank = priority.get(b.slug) ?? Number.POSITIVE_INFINITY;
		if (aRank !== bRank) return aRank - bRank;
		return 0;
	});
}

function pinBySlugOrder<T extends { slug: string }>(
	items: readonly T[],
	pinnedSlugs: readonly string[]
): T[] {
	if (pinnedSlugs.length === 0) return [...items];

	const rank = new Map(pinnedSlugs.map((slug, index) => [slug.trim().toLowerCase(), index]));

	return [...items].sort((a, b) => {
		const aRank = rank.get(a.slug.trim().toLowerCase()) ?? Number.POSITIVE_INFINITY;
		const bRank = rank.get(b.slug.trim().toLowerCase()) ?? Number.POSITIVE_INFINITY;
		if (aRank !== bRank) return aRank - bRank;
		return 0;
	});
}

export function sortAgentIntegrationsForEcosystem<T extends { slug: string }>(
	items: readonly T[],
	hostSlug: string,
	kind: 'agent-host' | 'mcp-client'
): T[] {
	const ecosystem = getAgentHostEcosystem(hostSlug);
	if (!ecosystem) return [...items];

	const pinned =
		kind === 'agent-host' ? ecosystem.relatedAgentSlugs : ecosystem.relatedMcpSlugs;
	return pinBySlugOrder(items, pinned);
}

export function buildAgentHostEcosystemChannelSiblingGridHubTitle(
	agentLabel: string,
	hostSlug: string
): string {
	const ecosystemId = getLandingEcosystemId(hostSlug);
	const agent = agentLabel.trim();

	if (ecosystemId === 'meta-consumer' && agent.length > 0) {
		return `${agent}: Meta channels first, then every supported network`;
	}

	if (ecosystemId === 'xai-grok' && agent.length > 0) {
		return `${agent}: X first, then every supported channel`;
	}

	if (ecosystemId === 'google-gemini' && agent.length > 0) {
		return `${agent}: Gemini-first — YouTube and every supported channel`;
	}

	if (ecosystemId === 'anthropic-claude' && agent.length > 0) {
		return `${agent}: Claude lab — every supported channel`;
	}

	return buildPublicAgentChannelSiblingGridHubTitle(agent);
}

/** Ecosystem for `/channels/{slug}` when the channel is first-class for a mapped agent host. */
export function getChannelPageEcosystemId(channelSlug: string): AgentHostEcosystemId | undefined {
	const channel = normalizeHostSlug(channelSlug);
	for (const profile of Object.values(ECOSYSTEM_PROFILES)) {
		if (profile.firstClassChannelSlugs.includes(channel)) {
			return profile.id;
		}
	}
	return undefined;
}

/** Primary agent host slug for channel-page ecosystem copy and MCP sort order. */
export function getPrimaryAgentHostSlugForChannelPage(channelSlug: string): string | undefined {
	const ecosystemId = getChannelPageEcosystemId(channelSlug);
	if (ecosystemId === 'meta-consumer') return 'meta-muse';
	if (ecosystemId === 'xai-grok') return 'grok-bot';
	if (ecosystemId === 'google-gemini') return 'gemini';
	return undefined;
}

/** Primary host or MCP slug for channel-page ecosystem copy and integration grid sort. */
export function getPrimaryEcosystemSurfaceSlugForChannelPage(
	channelSlug: string
): string | undefined {
	return (
		getPrimaryAgentHostSlugForChannelPage(channelSlug) ??
		(getChannelPageEcosystemId(channelSlug) === 'google-gemini' ? 'gemini' : undefined)
	);
}

/** Fourth WhoIsFor card on `/channels/{slug}` for vendor-aligned first-class channels. */
export function buildPublicChannelEcosystemAudienceTailoredCard(
	channelSlug: string,
	platformLabel: string
): AudienceCard | undefined {
	const ecosystemId = getChannelPageEcosystemId(channelSlug);
	const label = platformLabel.trim();
	if (!ecosystemId || label.length === 0) return undefined;

	if (ecosystemId === 'meta-consumer') {
		return {
			iconName: icons.MetaMuse.name,
			iconClass: 'text-sky-400',
			title: 'Meta Muse first-class',
			description: `${label} is a first-class Meta Muse channel. Message Meta Muse from muse.ai or WhatsApp, or use Muse Code MCP — then schedule every other network from the same OpenQuok workspace.`,
			containerClass: CARD_CONTAINER_CLASS
		};
	}

	if (ecosystemId === 'xai-grok') {
		return {
			iconName: icons.GrokBot.name,
			iconClass: 'text-rose-400',
			title: 'Grok Bot & xAI cloud desktop',
			description: `X is first-class for Grok Bot. Run openquok-core on xAI’s cloud computer with many named Bots, or draft posts from Cursor and other MCP clients before you approve on the calendar.`,
			containerClass: CARD_CONTAINER_CLASS
		};
	}

	if (ecosystemId === 'google-gemini') {
		return {
			iconName: icons.Gemini.name,
			iconClass: 'text-sky-400',
			title: 'Gemini-first in Google’s toolchain',
			description: `${label} fits Gemini Task and OpenQuok Connected Apps (MCP). YouTube is the flagship example for video and Shorts. You can also connect OpenQuok in Android Studio or Antigravity CLI, then schedule every other network from the same workspace.`,
			containerClass: CARD_CONTAINER_CLASS
		};
	}

	return undefined;
}

/** Append first-class hook on card 0 for ecosystem channel landings (mirrors agent × channel pages). */
export function applyPublicChannelPageAudienceFirstCardHook(
	cards: readonly AudienceCard[],
	channelSlug: string,
	platformLabel: string
): AudienceCard[] {
	const hostSlug = getPrimaryEcosystemSurfaceSlugForChannelPage(channelSlug);
	if (!hostSlug || !isFirstClassChannelForHost(hostSlug, channelSlug) || cards.length === 0) {
		return [...cards];
	}

	const hook = firstClassChannelAudienceHook(hostSlug, platformLabel);
	const [first, ...rest] = cards;
	return [
		{
			...first,
			description: `${first.description.trim().replace(/\.$/, '')}. ${hook}`
		},
		...rest
	];
}

/** Vendor-aligned FAQ rows prepended on `/channels/{slug}` (dedupe by title when merging). */
export function buildPublicChannelEcosystemFaqItems(params: {
	channelSlug: string;
	platformLabel: string;
}): PublicFaqItem[] {
	const { channelSlug, platformLabel } = params;
	const ecosystemId = getChannelPageEcosystemId(channelSlug);
	const hostSlug = getPrimaryEcosystemSurfaceSlugForChannelPage(channelSlug);
	if (!ecosystemId || !hostSlug) return [];

	const docsBase =
		getChannelPageEcosystemId(channelSlug) === 'google-gemini'
			? `/docs/mcp-setup-guides/${hostSlug}`
			: `/docs/agent-setup-guides/${hostSlug}`;
	const agentLinks = buildAgentFaqLinks(hostSlug, docsBase);
	const channelLanding = faqLink(
		agentLinks.agentChannel(channelSlug),
		`${platformLabel} agent landing`
	);

	if (ecosystemId === 'google-gemini') {
		return [
			{
				title: `Is ${platformLabel} Gemini-first on OpenQuok?`,
				description: `Yes. Google’s Gemini MCP clients on OpenQuok are Gemini-first. ${googleGeminiFirstClassChannelFaqDescription(
					'android-studio',
					'/docs/mcp-setup-guides/android-studio',
					'Android Studio'
				)}`
			},
			{
				title: `How do Android Studio and Antigravity CLI fit ${platformLabel} scheduling?`,
				description: `${googleGeminiSurfaceCompareFaqDescription()} Open the ${channelLanding} for ${platformLabel} CLI examples.${
					channelSlug === 'youtube'
						? ` For faceless mini docs, explainers, and animation workflows, see the ${faqLink(publicFaqHref.blogClaudeFacelessYoutube, 'Claude faceless YouTube guide')}.`
						: ''
				}`
			}
		];
	}

	if (ecosystemId === 'xai-grok') {
		return [
			{
				title: `Which agent is first-class for ${platformLabel}?`,
				description: `${platformLabel} is first-class for Grok Bot on OpenQuok. Open the ${channelLanding} for xAI cloud-desktop setup, openquok-core skills, and ${platformLabel} CLI examples. For Virlo, second-brain notes, and full routine prompts, see the ${faqLink(publicFaqHref.blogGrokBotSecondBrain, 'Grok Bot second brain full guide')}.`
			},
			{
				title: `How do Grok Bot, OpenClaw, and Cursor fit ${platformLabel} scheduling?`,
				description: `${buildAgentHostPickerFaqDescription('grok-bot')} Choose ${faqLink(publicFaqHref.cursorLanding, 'Cursor')} MCP when you want in-editor openquok-core tool calls without running a cloud desktop teammate.`
			}
		];
	}

	if (ecosystemId === 'meta-consumer') {
		return [
			{
				title: `Is ${platformLabel} first-class for Meta Muse?`,
				description: `Yes. ${platformLabel} is a first-class Meta Muse channel on OpenQuok. ${metaOwnedFirstClassChannelFaqDescription(
					'meta-muse',
					'/docs/agent-setup-guides/meta-muse',
					'Meta Muse'
				)}`
			}
		];
	}

	return [];
}

export function buildAgentHostEcosystemChannelSiblingGridHubDescription(
	agentLabel: string,
	hostSlug: string
): string {
	const ecosystemId = getLandingEcosystemId(hostSlug);
	const agent = agentLabel.trim();

	if (ecosystemId === 'meta-consumer' && agent.length > 0) {
		return `Start with Facebook, Instagram, and Threads for ${agent}. Then open every other supported channel for workflows, CLI examples, and FAQs.`;
	}

	if (ecosystemId === 'openai-personal-agents' && agent.length > 0) {
		return `Pick a channel for ${agent} and OpenAI-aligned agent workflows. Compare Dots and OpenClaw on the integrations grid when you evaluate hosts.`;
	}

	if (ecosystemId === 'xai-grok' && agent.length > 0) {
		return `Start with X for ${agent}. Same workspace fits xAI today and SpaceXSI as it rolls out. Then open every other supported channel for workflows, CLI examples, and FAQs.`;
	}

	if (ecosystemId === 'google-gemini' && agent.length > 0) {
		return `Gemini-first scheduling for ${agent} — start with YouTube for video and Shorts, then open every other supported channel for workflows, CLI examples, and FAQs.`;
	}

	if (ecosystemId === 'anthropic-claude' && agent.length > 0) {
		return `Pick a channel for ${agent} and Claude-aligned workflows. Compare Claude Code and Claude Cowork on the integrations grid when you evaluate MCP surfaces.`;
	}

	return buildPublicAgentChannelSiblingGridHubDescription(agent);
}
