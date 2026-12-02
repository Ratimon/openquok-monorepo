import { icons } from '$data/icons';

import type { McpLandingSeed } from '$lib/content/constants/mcps/types';

/** Anthropic desktop app (organization MCP) — formerly Claude Cowork. */
export const claudeMcpSeed = {
	slug: 'claude',
	label: 'Claude',
	mcpClient: 'Claude',
	icon: icons.ClaudeGlyph.name,
	hubDescription: 'Add OpenQuok with custom connectors or managedMcpServers.',
	heroDescription:
		'Claude brings organization-wide AI workflows with custom connectors on the desktop app. Connect OpenQuok over MCP. Teammates draft and schedule social posts. Publish now, schedule for later, or approve drafts on the calendar or kanban.',
	metaDescription:
		'Connect OpenQuok MCP to Claude on the desktop app. Schedule social posts across the organization. Publish now, schedule for later, or approve drafts on the calendar or kanban.',
	workflowPhrase: 'your Claude desktop sessions',
	setupSteps: [
		'Access Claude on claude.com (desktop app).',
		'Generate a programmatic token for your workspace under Developers → Access.',
		'Add the openquok connector JSON from the configuration section via Custom connectors or managedMcpServers in organization settings.',
		'Start a new Claude session and verify with: List my connected social media accounts.'
	]
} satisfies McpLandingSeed;