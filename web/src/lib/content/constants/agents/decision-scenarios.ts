import { faqHrefAgent, faqLink, publicFaqHref } from '$lib/content/utils/publicFaqLinks';

/** Buyer scenarios aligned with agent host picker blog guidance. */
export type AgentHostDecisionScenarioId =
	| 'many-named-agents-cloud-desktop'
	| 'openai-workplace-chat'
	| 'self-hosted-data-control'
	| 'messaging-gateway-ui'
	| 'no-server-ops-cloud-browser'
	| 'model-agnostic'
	| 'editor-mcp-sessions';

export type AgentHostDecisionScenario = {
	id: AgentHostDecisionScenarioId;
	/** Short STE100 label for docs and FAQ cross-links. */
	title: string;
	/** Host slugs that fit this scenario (catalog `slug` / `agentId`). */
	hostSlugs: readonly string[];
};

export const AGENT_HOST_DECISION_SCENARIOS: readonly AgentHostDecisionScenario[] = [
	{
		id: 'many-named-agents-cloud-desktop',
		title: 'Many named agents on one cloud desktop',
		hostSlugs: ['grok-bot']
	},
	{
		id: 'openai-workplace-chat',
		title: 'ChatGPT, Slack, or Teams with an OpenAI cloud computer',
		hostSlugs: ['dots']
	},
	{
		id: 'self-hosted-data-control',
		title: 'Credentials on infrastructure you control',
		hostSlugs: ['openclaw', 'hermes', 'rakazo', 'openbot', 'mausbot', 'tucano', 'codync']
	},
	{
		id: 'messaging-gateway-ui',
		title: 'Telegram, WhatsApp, or Slack as the daily UI',
		hostSlugs: ['openclaw', 'hermes', 'rakazo']
	},
	{
		id: 'no-server-ops-cloud-browser',
		title: 'Persistent cloud browser without running a server',
		hostSlugs: ['grok-bot', 'dots', 'manus', 'cue', 'claude-duet']
	},
	{
		id: 'model-agnostic',
		title: 'Any LLM vendor or self-hosted model',
		hostSlugs: [
			'openclaw',
			'hermes',
			'thinkrail',
			'orca',
			'rakazo',
			'openbot',
			'mausbot',
			'tucano',
			'codync'
		]
	},
	{
		id: 'editor-mcp-sessions',
		title: 'In-repo MCP tool calls in your editor',
		hostSlugs: []
	}
];

const scenariosById = new Map(AGENT_HOST_DECISION_SCENARIOS.map((scenario) => [scenario.id, scenario]));

export function getAgentHostDecisionScenario(
	id: AgentHostDecisionScenarioId
): AgentHostDecisionScenario | undefined {
	return scenariosById.get(id);
}

export function listAgentHostSlugsForScenario(id: AgentHostDecisionScenarioId): readonly string[] {
	return scenariosById.get(id)?.hostSlugs ?? [];
}

/**
 * FAQ-style cross-host picker (Grok Bot vs OpenClaw vs Dots) with link to the scenario blog post.
 */
export function buildAgentHostPickerFaqDescription(forHostSlug: string): string {
	const slug = forHostSlug.trim().toLowerCase();
	const blog = faqLink(
		publicFaqHref.blogGrokBotVsOpenclaw,
		'Grok Bot vs OpenClaw guide'
	);

	if (slug === 'dots') {
		return `Choose ${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')} for many xAI teammates on one shared cloud desktop. Choose ${faqLink(publicFaqHref.openclawLanding, 'OpenClaw')} for self-hosted Telegram, WhatsApp, or Slack on your hardware. Choose Dots when you live in ChatGPT, Slack, or Teams and want OpenAI-managed cloud computers. See the ${blog} for scenario guidance.`;
	}

	if (slug === 'grok-bot') {
		const secondBrain = faqLink(
			publicFaqHref.blogGrokBotSecondBrain,
			'Grok Bot second brain full guide'
		);
		return `Choose Grok Bot for many named Bots on one xAI cloud desktop without server ops. Choose ${faqLink(publicFaqHref.rakazoLanding, 'Rakazo')} when you want an open-source, self-hosted teammate platform with sandbox computers and your own model keys. Choose ${faqLink(publicFaqHref.grokBuildLanding, 'Grok Build')} MCP when you want the xAI coding agent in your terminal. Choose ${faqLink(publicFaqHref.openclawLanding, 'OpenClaw')} when you must self-host and message from Telegram, WhatsApp, or Slack. Choose ${faqLink(publicFaqHref.dotsLanding, 'Dots')} for OpenAI workplace chat. See the ${blog}. For Virlo, Notion or Obsidian, and full routine prompts, see the ${secondBrain}.`;
	}

	if (slug === 'claude-duet') {
		return `Choose ${faqLink(publicFaqHref.claudeDuetLanding, 'Claude Duet')} for Anthropic’s proactive app on iOS, Android, and claude.ai with a virtual machine. Choose ${faqLink(publicFaqHref.claudeCodeLanding, 'Claude Code')} MCP when the terminal is home. Choose ${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')} or ${faqLink(publicFaqHref.dotsLanding, 'Dots')} for other vendor cloud teammates. See the ${blog}.`;
	}

	if (slug === 'rakazo') {
		return `Choose Rakazo when you want self-hosted persistent bots with sandboxed computers and your own model keys. Choose ${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')} when you prefer a managed xAI cloud desktop without operating a server. Choose ${faqLink(publicFaqHref.openclawLanding, 'OpenClaw')} or ${faqLink(faqHrefAgent('hermes'), 'Hermes Agent')} for gateway-first Telegram or WhatsApp setups. See the ${blog}.`;
	}

	if (slug === 'openbot') {
		return `Choose OpenBot when you want a polished macOS-first desktop with many model-agnostic agents on your own computer. Choose ${faqLink(publicFaqHref.rakazoLanding, 'Rakazo')} when you need a self-hosted API and per-bot sandboxes on your infrastructure. Choose ${faqLink(publicFaqHref.openclawLanding, 'OpenClaw')} or ${faqLink(faqHrefAgent('hermes'), 'Hermes Agent')} when Telegram or WhatsApp is the daily UI. See the ${blog}.`;
	}

	if (slug === 'mausbot') {
		return `Choose ${faqLink(publicFaqHref.mausbotLanding, 'MausBot')} when you want a free open-source desktop chat app with many bots and native Claude, Codex, or Grok CLIs on your machine. Choose ${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')} when you prefer a managed xAI cloud teammate without running desktop software. Choose ${faqLink(publicFaqHref.openbotLanding, 'OpenBot')} or ${faqLink(publicFaqHref.rakazoLanding, 'Rakazo')} for other BYO desktop or self-hosted patterns. See the ${blog}.`;
	}

	if (slug === 'tucano') {
		return `Choose ${faqLink(publicFaqHref.tucanoLanding, 'Tucano')} when you want channel-based agent teams, routines, and per-agent harness choice on your desktop. Choose ${faqLink(publicFaqHref.mausbotLanding, 'MausBot')} for open-source multi-bot chat with a bot list and skill recorder. Choose ${faqLink(publicFaqHref.openbotLanding, 'OpenBot')} for macOS-first multi-agent rooms. See the ${blog}.`;
	}

	if (slug === 'codync') {
		return `Choose ${faqLink(publicFaqHref.codyncLanding, 'Codync')} when you want a free Apache host with ACP agents, group rooms, phone approvals, and routines on your sandbox. Choose ${faqLink(publicFaqHref.mausbotLanding, 'MausBot')} for a bot-list desktop app with automations and skill recorder. Choose ${faqLink(publicFaqHref.tucanoLanding, 'Tucano')} for channel-based harness teams. See the ${blog}.`;
	}

	if (slug === 'openclaw' || slug === 'hermes') {
		const self = faqLink(faqHrefAgent(slug), slug === 'openclaw' ? 'OpenClaw' : 'Hermes Agent');
		return `${self} fits self-hosted gateways and messaging-first scheduling. Choose ${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')} or ${faqLink(publicFaqHref.dotsLanding, 'Dots')} when you want a vendor cloud computer instead. See the ${blog}.`;
	}

	return `Compare ${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')}, ${faqLink(publicFaqHref.openclawLanding, 'OpenClaw')}, and ${faqLink(publicFaqHref.dotsLanding, 'Dots')} by scenario on the ${blog}. Browse ${faqLink(publicFaqHref.agents, 'agent hosts and MCP clients')}.`;
}
