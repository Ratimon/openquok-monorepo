import { icons } from '$data/icons';

import type { McpLandingSeed } from '$lib/content/constants/mcps/types';
import { faqHrefAgent, faqLink, publicFaqHref } from '$lib/content/utils/publicFaqLinks';

export const grok_buildMcpSeed = {
	slug: 'grok-build',
	label: 'Grok Build',
	mcpClient: 'Grok Build',
	icon: icons.GrokBuild.name,
	hubDescription:
		'Add OpenQuok with grok mcp add. Schedule social posts from the Grok Build terminal TUI.',
	heroDescription:
		'Grok Build is xAI’s unified coding brand. This path is the terminal TUI. It runs with plugins, skills, and MCP. Connect OpenQuok over HTTP. Draft and schedule social posts beside your code. You approve on the calendar or kanban. Use the Cursor landing for the desktop app and .cursor/mcp.json.',
	metaDescription:
		'Connect OpenQuok MCP to Grok Build. Run grok mcp add, then schedule social posts from the unified terminal agent. You approve drafts on the calendar or kanban.',
	workflowPhrase: 'your terminal',
	setupSteps: [
		'Install Grok Build from grok.com/build, or run cursor-agent update --channel grok if you migrate from the Cursor CLI.',
		'Generate an opo_ programmatic token under Developers → Access.',
		'Run grok mcp add --transport http openquok with the OpenQuok MCP URL from the configuration section.',
		'Start grok and ask: List my connected social media accounts.'
	],
	overrides: {
		faqItemsPrepend: [
			{
				title: 'What is Grok Build?',
				description: `Grok Build is xAI's unified coding brand: the desktop app and the terminal TUI. This guide is the TUI. It is not the Grok chatbot and not ${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')} cloud teammates. Add OpenQuok MCP with grok mcp add. See ${faqLink(publicFaqHref.grokBuildAgentGuide, 'Grok Build MCP setup')}.`
			},
			{
				title: 'How does Grok Build relate to Cursor?',
				description: `In late 2026, xAI brings Cursor coding products under ${faqLink(publicFaqHref.grokBuildLanding, 'Grok Build')}. The desktop app keeps ${faqLink(publicFaqHref.cursorMcpGuide, '.cursor/mcp.json')} and Agent and Composer—see the ${faqLink(publicFaqHref.cursorLanding, 'Cursor')} landing. This landing is the terminal TUI. Run cursor-agent update --channel grok to migrate CLI sessions and keep MCP servers such as OpenQuok.`
			}
		],
		faqPatchesByTitle: {
			'Why use Grok Build MCP instead of an agent host?': {
				description: `${faqLink(publicFaqHref.grokBotLanding, 'Grok Bot')} fits always-on cloud teammates. ${faqLink(faqHrefAgent('openclaw'), 'OpenClaw')} and ${faqLink(faqHrefAgent('hermes'), 'Hermes')} fit chat gateways. Grok Build fits when OpenQuok should live in your terminal next to code. Many teams use both.`
			},
			'How do I verify the connection?': {
				description: `Start a fresh grok session. Ask: List my connected social media accounts. See the ${faqLink(publicFaqHref.grokBuildAgentGuide, 'Grok Build MCP setup guide')}.`
			}
		}
	}
} satisfies McpLandingSeed;
