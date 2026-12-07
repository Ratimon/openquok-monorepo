import type { GetListingPresenter } from '$lib/listings/GetListing.presenter.svelte';
import type { GetPublicPricingPresenter } from '$lib/billing/GetPublicPricing.presenter.svelte';
import type { LinkDirectoryRepository } from '$lib/link-directory/LinkDirectory.repository';

export type CatalogToolFailure = { ok: false; message: string };
export type CatalogToolSuccess<T extends Record<string, unknown>> = { ok: true; data: T };
export type CatalogToolResult<T extends Record<string, unknown>> =
	| CatalogToolSuccess<T>
	| CatalogToolFailure;

export type CatalogMcpServerDeps = {
	siteUrl: string;
	listings: GetListingPresenter;
	linkDirectory: LinkDirectoryRepository;
	pricing: GetPublicPricingPresenter;
	fetch?: typeof globalThis.fetch;
};