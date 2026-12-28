import { getPublicPricingPresenter } from '$lib/billing';
import { extensionsHubPresenter } from '$lib/extensions-hub';
import { linkDirectoryRepository } from '$lib/link-directory';

import type { CatalogMcpServerDeps } from './catalogToolTypes';

export function createServerCatalogMcpDeps(siteUrl: string): CatalogMcpServerDeps {
	return {
		siteUrl,
		listings: extensionsHubPresenter,
		linkDirectory: linkDirectoryRepository,
		pricing: getPublicPricingPresenter,
		fetch: globalThis.fetch
	};
}

/** Browser WebMCP (PR3): same contracts, public CMS `fetch` on the page origin. */
export function createBrowserCatalogMcpDeps(siteUrl: string): CatalogMcpServerDeps {
	return createServerCatalogMcpDeps(siteUrl);
}