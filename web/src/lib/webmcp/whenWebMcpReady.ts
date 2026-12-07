import { isWebMcpAvailable } from '$lib/webmcp/isWebMcpAvailable';

const DEFAULT_TIMEOUT_MS = 10_000;
const POLL_INTERVAL_MS = 50;

/**
 * Resolves when `document.modelContext` is available (Chromium WebMCP preview).
 * Polls briefly so registration is not skipped when the API appears after first paint.
 */
export function whenWebMcpReady(timeoutMs = DEFAULT_TIMEOUT_MS): Promise<WebMCP.ModelContext> {
	if (typeof document === 'undefined') {
		return Promise.reject(new Error('WebMCP requires a browser document'));
	}

	const immediate = document.modelContext;
	if (immediate) {
		return Promise.resolve(immediate);
	}

	return new Promise((resolve, reject) => {
		const started = Date.now();

		const tick = () => {
			if (isWebMcpAvailable() && document.modelContext) {
				resolve(document.modelContext);
				return;
			}
			if (Date.now() - started >= timeoutMs) {
				reject(new Error('WebMCP modelContext not available within timeout'));
				return;
			}
			window.setTimeout(tick, POLL_INTERVAL_MS);
		};

		tick();
	});
}