import {
	executeGetPublicPageContext,
	type PseoToolExecutorDeps,
	type PseoToolResult
} from '$lib/webmcp/pseoToolExecutors';
import { parsePublicPageRoute } from '$lib/webmcp/utils/parsePublicPageRoute';
import { webOriginPseoMcpToolDescriptions } from '$lib/mcp/webOriginMcpToolCopy';
import { registerWebMcpTool } from '$lib/webmcp/registerWebMcpTool.svelte';

function pseoResultToWeb<T extends Record<string, unknown>>(
	result: PseoToolResult<T>
): T | { error: string } {
	if (!result.ok) return { error: result.message };
	return result.data;
}

function shouldRegisterPageContextTool(pathname: string): boolean {
	const routeContext = parsePublicPageRoute(pathname);
	return routeContext.kind !== 'other';
}

/** Tools that only apply on pSEO / catalog hub routes (unregister on navigate away). */
export function registerRouteScopedWebMcpTools(deps: PseoToolExecutorDeps): () => void {
	if (!shouldRegisterPageContextTool(deps.pathname)) {
		return () => {};
	}

	const cleanup = registerWebMcpTool({
		name: 'get_public_page_context',
		description: webOriginPseoMcpToolDescriptions.get_public_page_context,
		inputSchema: { type: 'object', properties: {} },
		annotations: { readOnlyHint: true },
		async execute() {
			return pseoResultToWeb(executeGetPublicPageContext(deps));
		}
	});

	return cleanup;
}