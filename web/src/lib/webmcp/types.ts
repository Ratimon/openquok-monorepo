export type WebMcpToolAnnotations = {
	readOnlyHint?: boolean;
};

export type WebMcpToolExecuteContext = {
	signal?: AbortSignal;
};

export type WebMcpJsonSchema = {
	type: 'object';
	properties: Record<string, unknown>;
	required?: string[];
};

export type WebMcpToolDefinition = {
	name: string;
	description: string;
	inputSchema: WebMcpJsonSchema;
	execute: (
		input: Record<string, unknown>,
		context?: WebMcpToolExecuteContext
	) => Promise<unknown> | unknown;
	annotations?: WebMcpToolAnnotations;
};

export type RegisterWebMcpToolOptions = {
	exposedTo?: string[];
};