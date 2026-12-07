/** Tell browser agents to wait before reading tools (lazy / async registration). */
export function notifyWebMcpToolsPending(promise: Promise<unknown>): void {
	if (typeof document === 'undefined') return;
	try {
		document.modelContext?.waitForToolsUntil(promise);
	} catch {
		// Document not fully active or WebMCP unavailable — registration no-op is fine.
	}
}