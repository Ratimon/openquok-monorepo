import { getRootPathPublicAgent } from '$lib/area-public/constants/getRootPathPublicAgents';
import { listPublicAgentsForHub } from '$lib/content/constants/agents';
import { getPublicAgentChannelBySlug } from '$lib/content/constants/agents/channels';
import {
	listPublicChannelsForAgentChannelHub,
	listPublicDirectoryChannelsForHub
} from '$lib/content/constants/channels';
import { listPublicMcpLandingPages } from '$lib/content/constants/mcps';
import { route } from '$lib/utils/path';

export type AgentIntegrationIndexEntry = {
	slug: string;
	title: string;
	kind: 'agent-host' | 'mcp-client';
	available: boolean;
	hubUrl: string;
	channelSlugs: string[];
};

/** Compact build-time catalog for `list_agent_integrations` (no HTML, no FAQ bodies). */
export function buildAgentIntegrationsIndex(siteUrl: string): AgentIntegrationIndexEntry[] {
	const origin = siteUrl.replace(/\/+$/, '');
	const channels = [
		...listPublicChannelsForAgentChannelHub(),
		...listPublicDirectoryChannelsForHub()
	];
	const channelSlugs = [...new Set(channels.map((c) => c.slug))];

	const entries: AgentIntegrationIndexEntry[] = [];

	for (const agent of listPublicAgentsForHub()) {
		const supported = channelSlugs.filter((slug) =>
			Boolean(getPublicAgentChannelBySlug(agent.slug, slug))
		);
		entries.push({
			slug: agent.slug,
			title: agent.agentLabel,
			kind: 'agent-host',
			available: agent.available,
			hubUrl: `${origin}${route(getRootPathPublicAgent(agent.slug))}`,
			channelSlugs: supported
		});
	}

	for (const mcp of listPublicMcpLandingPages()) {
		const supported = channelSlugs.filter((slug) =>
			Boolean(getPublicAgentChannelBySlug(mcp.slug, slug))
		);
		entries.push({
			slug: mcp.slug,
			title: mcp.agentLabel,
			kind: 'mcp-client',
			available: mcp.available,
			hubUrl: `${origin}${route(getRootPathPublicAgent(mcp.slug))}`,
			channelSlugs: supported
		});
	}

	return entries.sort((a, b) => a.title.localeCompare(b.title));
}

export function listAgentIntegrationsForChannelFromIndex(
	index: AgentIntegrationIndexEntry[],
	channelSlug: string
) {
	const key = channelSlug.trim().toLowerCase();
	return index
		.filter((entry) => entry.channelSlugs.includes(key))
		.map(({ slug, title, kind, available, hubUrl }) => ({
			slug,
			title,
			kind,
			available,
			hubUrl,
			channelLandingUrl: `${hubUrl}/${encodeURIComponent(key)}`
		}));
}