import {
	webOriginMcpParamDescriptions,
	webOriginPseoMcpToolDescriptions
} from '$lib/mcp/webOriginMcpToolCopy';
import {
	executeGetPublicChannel,
	executeListAgentIntegrations,
	executeListPublicChannels,
	executeNavigateToPage,
	type PseoToolExecutorDeps,
	type PseoToolResult
} from '$lib/webmcp/pseoToolExecutors';
import { registerWebMcpToolDefinitions } from '$lib/webmcp/registerWebMcpTool.svelte';
import type { WebMcpToolDefinition } from '$lib/webmcp/types';

function pseoResultToWeb<T extends Record<string, unknown>>(
	result: PseoToolResult<T>
): T | { error: string } {
	if (!result.ok) return { error: result.message };
	return result.data;
}

function defineGlobalPseoWebMcpTools(deps: PseoToolExecutorDeps): WebMcpToolDefinition[] {
	const p = webOriginMcpParamDescriptions;

	return [
		{
			name: 'navigate_to_page',
			description: webOriginPseoMcpToolDescriptions.navigate_to_page,
			inputSchema: {
				type: 'object',
				properties: {
					path: { type: 'string', description: p.navigatePath }
				},
				required: ['path']
			},
			async execute(input) {
				const path = typeof input.path === 'string' ? input.path : '';
				return pseoResultToWeb(executeNavigateToPage({ path }, deps));
			}
		},
		{
			name: 'list_public_channels',
			description: webOriginPseoMcpToolDescriptions.list_public_channels,
			inputSchema: { type: 'object', properties: {} },
			annotations: { readOnlyHint: true },
			async execute() {
				return pseoResultToWeb(executeListPublicChannels(deps));
			}
		},
		{
			name: 'get_public_channel',
			description: webOriginPseoMcpToolDescriptions.get_public_channel,
			inputSchema: {
				type: 'object',
				properties: {
					slug: { type: 'string', description: p.channelKey }
				},
				required: ['slug']
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const slug = typeof input.slug === 'string' ? input.slug : '';
				return pseoResultToWeb(executeGetPublicChannel({ slug }, deps));
			}
		},
		{
			name: 'list_agent_integrations',
			description: webOriginPseoMcpToolDescriptions.list_agent_integrations,
			inputSchema: {
				type: 'object',
				properties: {
					channelSlug: { type: 'string', description: p.agentChannelFilter }
				}
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const channelSlug =
					typeof input.channelSlug === 'string' ? input.channelSlug : undefined;
				return pseoResultToWeb(executeListAgentIntegrations({ channelSlug }, deps));
			}
		}
	];
}

export function registerPublicPseoWebMcpTools(deps: PseoToolExecutorDeps): () => void {
	return registerWebMcpToolDefinitions(defineGlobalPseoWebMcpTools(deps));
}