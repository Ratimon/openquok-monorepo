import type { ExtensionTypeFilter } from '$lib/extensions-hub/extensions-hub.types';
import { mapBuildBacklinksSortToApi } from '$lib/link-directory/utils/hub/buildBuildBacklinksHubNavigationUrl';

import { loadCatalogSearchIndex } from './loadCatalogSearchIndex';
import {
	searchBuildBacklinksCatalogIndex,
	searchCatalogListingIndex
} from './searchCatalogIndex';
import {
	absoluteBuildingBlockListingUrl,
	absoluteBuildBacklinksSiteUrl,
	absolutePlaybookListingUrl
} from './catalogToolUrls';
import type { CatalogMcpServerDeps, CatalogToolResult } from './catalogToolTypes';
import {
	mapBuildingBlockDetailPayload,
	mapBuildBacklinksSiteDetailPayload,
	mapBuildBacklinksSiteToSearchHit,
	mapBuildingBlockCardToSearchHit,
	mapPlaybookCardToSearchHit,
	mapPlaybookDetailPayload,
	type CatalogBuildBacklinksSearchHit,
	type CatalogListingSearchHit
} from './mapCatalogMcpPayloads';

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 50;

function clampLimit(limit: number | undefined): number {
	const value = limit ?? DEFAULT_LIMIT;
	return Math.min(Math.max(1, value), MAX_LIMIT);
}

function normalizeSearchTerm(query: string | undefined): string | null {
	const trimmed = query?.trim() ?? '';
	return trimmed.length ? trimmed : null;
}

function parseExtensionType(type: string | undefined): ExtensionTypeFilter | null {
	if (!type?.trim()) return null;
	const key = type.trim().toLowerCase();
	if (key === 'all') return null;
	if (key === 'skills' || key === 'mcp' || key === 'both' || key === 'official') {
		return key;
	}
	return null;
}

function hasListingHubFilters(input: {
	categorySlug?: string;
	tagSlugs?: string[];
}): boolean {
	const category = input.categorySlug?.trim();
	if (category) return true;
	const tags = input.tagSlugs?.map((s) => s.trim()).filter(Boolean);
	return Boolean(tags?.length);
}

function hasBuildBacklinksHubFilters(input: {
	categorySlug?: string;
	tagSlugs?: string[];
	sort?: string;
}): boolean {
	if (hasListingHubFilters(input)) return true;
	const sort = input.sort?.trim();
	return Boolean(sort && sort !== 'dr_desc');
}

export async function executeSearchPlaybooks(
	input: {
		query?: string;
		limit?: number;
		categorySlug?: string;
		tagSlugs?: string[];
	},
	deps: CatalogMcpServerDeps
): Promise<
	CatalogToolResult<{
		query: string | null;
		count: number;
		results: CatalogListingSearchHit[];
	}>
> {
	const limit = clampLimit(input.limit);
	const searchTerm = normalizeSearchTerm(input.query);
	const tagSlugs = input.tagSlugs?.map((s) => s.trim()).filter(Boolean);

	if (searchTerm && !hasListingHubFilters(input)) {
		const indexResults = searchCatalogListingIndex(
			'playbook',
			loadCatalogSearchIndex(),
			searchTerm,
			deps.siteUrl,
			limit
		);
		if (indexResults.length > 0) {
			return {
				ok: true,
				data: {
					query: searchTerm,
					count: indexResults.length,
					results: indexResults
				}
			};
		}
	}

	const { stacks, count } = await deps.listings.loadPublishedStacksVm({
		limit,
		searchTerm,
		tagSlugs: tagSlugs?.length ? tagSlugs : null,
		categorySlug: input.categorySlug?.trim() || null,
		fetch: deps.fetch
	});

	const results = stacks.map((stack) =>
		mapPlaybookCardToSearchHit(
			stack,
			absolutePlaybookListingUrl(deps.siteUrl, stack.ownerUsername, stack.slug)
		)
	);

	return {
		ok: true,
		data: {
			query: searchTerm,
			count,
			results
		}
	};
}

export async function executeSearchBuildingBlocks(
	input: {
		query?: string;
		limit?: number;
		categorySlug?: string;
		tagSlugs?: string[];
		extensionType?: string;
	},
	deps: CatalogMcpServerDeps
): Promise<
	CatalogToolResult<{
		query: string | null;
		count: number;
		results: CatalogListingSearchHit[];
	}>
> {
	const limit = clampLimit(input.limit);
	const searchTerm = normalizeSearchTerm(input.query);
	const tagSlugs = input.tagSlugs?.map((s) => s.trim()).filter(Boolean);
	const extensionType = parseExtensionType(input.extensionType);

	if (
		searchTerm &&
		!hasListingHubFilters(input) &&
		!extensionType &&
		input.extensionType?.trim().toLowerCase() !== 'official'
	) {
		const indexResults = searchCatalogListingIndex(
			'building_block',
			loadCatalogSearchIndex(),
			searchTerm,
			deps.siteUrl,
			limit
		);
		if (indexResults.length > 0) {
			return {
				ok: true,
				data: {
					query: searchTerm,
					count: indexResults.length,
					results: indexResults
				}
			};
		}
	}

	const { listings, count } = await deps.listings.loadPublishedExtensionsVm({
		limit,
		skip: 0,
		searchTerm,
		tagSlugs: tagSlugs?.length ? tagSlugs : null,
		categorySlug: input.categorySlug?.trim() || null,
		extensionType: extensionType && extensionType !== 'official' ? extensionType : null,
		fetch: deps.fetch
	});

	let results = listings.map((listing) =>
		mapBuildingBlockCardToSearchHit(
			listing,
			absoluteBuildingBlockListingUrl(deps.siteUrl, listing.ownerUsername, listing.slug)
		)
	);

	if (extensionType === 'official') {
		results = results.filter((row) => row.isOfficial);
	}

	return {
		ok: true,
		data: {
			query: searchTerm,
			count,
			results
		}
	};
}

export async function executeGetListing(
	input: { slug: string; kind?: 'playbook' | 'building_block' | 'auto' },
	deps: CatalogMcpServerDeps
): Promise<
	CatalogToolResult<{
		kind: 'playbook' | 'building_block';
		slug: string;
		url: string;
		listing: Record<string, unknown>;
	}>
> {
	const slug = input.slug?.trim() ?? '';
	if (!slug) {
		return { ok: false, message: 'slug is required' };
	}

	const kind = input.kind ?? 'auto';

	if (kind === 'building_block' || kind === 'auto') {
		const extension = await deps.listings.loadPublishedExtensionBySlugVm(slug, deps.fetch);
		if (extension) {
			return {
				ok: true,
				data: {
					kind: 'building_block',
					slug,
					url: absoluteBuildingBlockListingUrl(
						deps.siteUrl,
						extension.owner?.username,
						slug
					),
					listing: mapBuildingBlockDetailPayload(extension)
				}
			};
		}
		if (kind === 'building_block') {
			return { ok: false, message: `No published building block found for slug "${slug}"` };
		}
	}

	const playbook = await deps.listings.loadPublishedStackBySlugVm(slug, deps.fetch);
	if (!playbook) {
		return { ok: false, message: `No published listing found for slug "${slug}"` };
	}

	return {
		ok: true,
		data: {
			kind: 'playbook',
			slug,
			url: absolutePlaybookListingUrl(deps.siteUrl, playbook.owner?.username, slug),
			listing: mapPlaybookDetailPayload(playbook)
		}
	};
}

export async function executeSearchBuildBacklinksSites(
	input: {
		query?: string;
		limit?: number;
		categorySlug?: string;
		tagSlugs?: string[];
		sort?: string;
	},
	deps: CatalogMcpServerDeps
): Promise<
	CatalogToolResult<{
		query: string | null;
		count: number;
		results: CatalogBuildBacklinksSearchHit[];
	}>
> {
	const limit = clampLimit(input.limit);
	const searchTerm = normalizeSearchTerm(input.query);
	const tagSlugs = input.tagSlugs?.map((s) => s.trim()).filter(Boolean);
	const sortKey = (input.sort?.trim() || 'dr_desc') as Parameters<typeof mapBuildBacklinksSortToApi>[0];
	const sortApi = mapBuildBacklinksSortToApi(sortKey);

	if (searchTerm && !hasBuildBacklinksHubFilters(input)) {
		const indexResults = searchBuildBacklinksCatalogIndex(
			loadCatalogSearchIndex(),
			searchTerm,
			deps.siteUrl,
			limit
		);
		if (indexResults.length > 0) {
			return {
				ok: true,
				data: {
					query: searchTerm,
					count: indexResults.length,
					results: indexResults
				}
			};
		}
	}

	const published = await deps.linkDirectory.getPublishedSites({
		limit,
		skip: 0,
		searchTerm,
		categorySlug: input.categorySlug?.trim() || null,
		tagSlugs: tagSlugs?.length ? tagSlugs : null,
		sortByKey: sortApi.sortByKey,
		sortByOrder: sortApi.sortByOrder,
		fetch: deps.fetch
	});

	const results = published.sites.map((site) =>
		mapBuildBacklinksSiteToSearchHit(
			site,
			absoluteBuildBacklinksSiteUrl(deps.siteUrl, site.slug)
		)
	);

	return {
		ok: true,
		data: {
			query: searchTerm,
			count: published.count,
			results
		}
	};
}

export async function executeGetBuildBacklinksSite(
	input: { slug: string },
	deps: CatalogMcpServerDeps
): Promise<
	CatalogToolResult<{
		slug: string;
		url: string;
		site: Record<string, unknown>;
	}>
> {
	const slug = input.slug?.trim() ?? '';
	if (!slug) {
		return { ok: false, message: 'slug is required' };
	}

	const site = await deps.linkDirectory.getPublishedSiteBySlug(slug, deps.fetch);
	if (!site) {
		return { ok: false, message: `No published build-backlinks site found for slug "${slug}"` };
	}

	return {
		ok: true,
		data: {
			slug,
			url: absoluteBuildBacklinksSiteUrl(deps.siteUrl, slug),
			site: mapBuildBacklinksSiteDetailPayload(site)
		}
	};
}