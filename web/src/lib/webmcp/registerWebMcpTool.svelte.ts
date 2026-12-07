import { notifyWebMcpToolsPending } from '$lib/webmcp/notifyWebMcpToolsPending';
import { whenWebMcpReady } from '$lib/webmcp/whenWebMcpReady';
import type { RegisterWebMcpToolOptions, WebMcpToolDefinition } from '$lib/webmcp/types';

function devWarnRegisterFailure(toolName: string, err: unknown): void {
	if (!import.meta.env.DEV) return;
	const message = err instanceof Error ? err.message : String(err);
	console.warn(`[WebMCP] registerTool failed for "${toolName}": ${message}`);
}

async function registerDefinitionsAsync(
	tools: WebMcpToolDefinition[],
	signal: AbortSignal,
	options?: RegisterWebMcpToolOptions
): Promise<void> {
	const modelContext = await whenWebMcpReady();
	if (signal.aborted) return;

	const registeredNames: string[] = [];

	await Promise.all(
		tools.map(async (tool) => {
			if (signal.aborted) return;
			try {
				await modelContext.registerTool(
					{
						name: tool.name,
						description: tool.description,
						inputSchema: tool.inputSchema,
						annotations: tool.annotations,
						execute: (input, context) =>
							tool.execute(input as Record<string, unknown>, context)
					},
					{
						signal,
						exposedTo: options?.exposedTo
					}
				);
				if (!signal.aborted) registeredNames.push(tool.name);
			} catch (err) {
				if (signal.aborted) return;
				devWarnRegisterFailure(tool.name, err);
			}
		})
	);

	if (import.meta.env.DEV && !signal.aborted && registeredNames.length > 0) {
		console.debug(`[WebMCP] registered ${registeredNames.length} tool(s):`, registeredNames);
	}
}

/**
 * Register multiple WebMCP tools; abort the returned cleanup to unregister all.
 * No-op when WebMCP never becomes available (promise settles without registering).
 */
export function registerWebMcpToolDefinitions(
	tools: WebMcpToolDefinition[],
	options?: RegisterWebMcpToolOptions
): () => void {
	if (typeof document === 'undefined' || tools.length === 0) {
		return () => {};
	}

	const controller = new AbortController();
	const ready = registerDefinitionsAsync(tools, controller.signal, options);
	notifyWebMcpToolsPending(ready);

	return () => controller.abort();
}

/**
 * Register one WebMCP tool for the lifetime of the returned cleanup (abort unregisters).
 */
export function registerWebMcpTool(
	tool: WebMcpToolDefinition,
	options?: RegisterWebMcpToolOptions
): () => void {
	return registerWebMcpToolDefinitions([tool], options);
}