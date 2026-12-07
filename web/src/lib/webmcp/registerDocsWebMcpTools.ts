import {
	type DocsToolExecutorDeps,
	executeGetSiteOverview,
	executeReadPage,
	executeSearchDocs,
	executeSubmitFeedback
} from '$lib/docs/mcp/docsToolExecutors';
import { isDocsToolFailure } from '$lib/docs/mcp/mcpJsonResult';
import {
	webOriginDocsMcpToolDescriptions,
	webOriginMcpParamDescriptions
} from '$lib/mcp/webOriginMcpToolCopy';
import { registerWebMcpToolDefinitions } from '$lib/webmcp/registerWebMcpTool.svelte';
import type { WebMcpToolDefinition } from '$lib/webmcp/types';

function defineDocsWebMcpTools(deps: DocsToolExecutorDeps): WebMcpToolDefinition[] {
	const p = webOriginMcpParamDescriptions;

	return [
		{
			name: 'search_docs',
			description: webOriginDocsMcpToolDescriptions.search_docs,
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: p.query },
					language: { type: 'string', description: p.docsLanguage }
				},
				required: ['query']
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const query = typeof input.query === 'string' ? input.query : '';
				const language = typeof input.language === 'string' ? input.language : undefined;
				const result = executeSearchDocs({ query, language }, deps);
				if (isDocsToolFailure(result)) {
					return { error: result.message };
				}
				return result.data;
			}
		},
		{
			name: 'read_page',
			description: webOriginDocsMcpToolDescriptions.read_page,
			inputSchema: {
				type: 'object',
				properties: {
					path: { type: 'string', description: p.docsPath }
				},
				required: ['path']
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const path = typeof input.path === 'string' ? input.path : '';
				const result = await executeReadPage({ path }, deps);
				if (isDocsToolFailure(result)) {
					return { error: result.message };
				}
				return result.data;
			}
		},
		{
			name: 'get_site_overview',
			description: webOriginDocsMcpToolDescriptions.get_site_overview,
			inputSchema: {
				type: 'object',
				properties: {}
			},
			annotations: { readOnlyHint: true },
			async execute() {
				const result = await executeGetSiteOverview(deps);
				if (isDocsToolFailure(result)) {
					return { error: result.message };
				}
				return result.data;
			}
		},
		{
			name: 'submit_feedback',
			description: webOriginDocsMcpToolDescriptions.submit_feedback,
			inputSchema: {
				type: 'object',
				properties: {
					path: { type: 'string', description: p.feedbackPath },
					message: { type: 'string', description: p.feedbackMessage }
				},
				required: ['path', 'message']
			},
			execute(input) {
				const path = typeof input.path === 'string' ? input.path : '';
				const message = typeof input.message === 'string' ? input.message : '';
				const result = executeSubmitFeedback({ path, message }, deps);
				if (isDocsToolFailure(result)) {
					return { error: result.message };
				}
				return result.data;
			}
		}
	];
}

/** Register the four documentation tools; returns a cleanup that unregisters all of them. */
export function registerDocsWebMcpTools(deps: DocsToolExecutorDeps): () => void {
	return registerWebMcpToolDefinitions(defineDocsWebMcpTools(deps));
}