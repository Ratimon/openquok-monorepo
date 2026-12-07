/** True when the Chromium WebMCP preview API is present on `document`. */
export function isWebMcpAvailable(): boolean {
	if (typeof document === 'undefined') return false;
	return 'modelContext' in document && document.modelContext != null;
}