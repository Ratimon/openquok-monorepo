import type { PseoToolExecutorDeps } from '$lib/webmcp/pseoToolExecutors';

import { registerCatalogWebMcpTools } from '$lib/webmcp/registerCatalogWebMcpTools';
import { registerPublicPseoWebMcpTools } from '$lib/webmcp/registerPublicPseoWebMcpTools';
import { registerRouteScopedWebMcpTools } from '$lib/webmcp/registerRouteScopedWebMcpTools';

export type MarketingWebMcpDeps = PseoToolExecutorDeps;

/** Catalog + global pSEO tools + route-scoped page context (public marketing site). */
export function registerMarketingWebMcpTools(deps: MarketingWebMcpDeps): () => void {
	const cleanups = [
		registerCatalogWebMcpTools(deps.siteUrl),
		registerPublicPseoWebMcpTools(deps),
		registerRouteScopedWebMcpTools(deps)
	];
	return () => {
		for (const cleanup of cleanups) cleanup();
	};
}