import type { DocsToolFailure, DocsToolResult } from './docsToolExecutors';

/** Standard MCP tool payload: human-readable JSON text + structured mirror for clients. */
export function mcpJsonResult<T extends Record<string, unknown>>(data: T): {
	content: [{ type: 'text'; text: string }];
	structuredContent: T;
} {
	return {
		content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
		structuredContent: data
	};
}

export function mcpToolError(message: string): {
	content: [{ type: 'text'; text: string }];
	isError: true;
} {
	return {
		content: [{ type: 'text', text: message }],
		isError: true
	};
}

export function docsToolResultToMcp<T extends Record<string, unknown>>(
	result: DocsToolResult<T>
):
	| ReturnType<typeof mcpJsonResult<T>>
	| ReturnType<typeof mcpToolError> {
	if (!result.ok) {
		return mcpToolError(result.message);
	}
	return mcpJsonResult(result.data);
}

/** @internal Narrow failure without exposing generic helpers at call sites. */
export function isDocsToolFailure(result: DocsToolResult<Record<string, unknown>>): result is DocsToolFailure {
	return !result.ok;
}
