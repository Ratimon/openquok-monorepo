import { tokenizeSearchQuery } from '$lib/docs/mcp/searchDocs';

import type { CatalogMcpSearchIndexEntry, CatalogMcpSearchIndexKind } from './catalogSearchIndex.types';
import {
	absoluteBuildingBlockListingUrl,
	absoluteBuildBacklinksSiteUrl,
	absolutePlaybookListingUrl
} from './catalogToolUrls';
import type { CatalogBuildBacklinksSearchHit, CatalogListingSearchHit } from './mapCatalogMcpPayloads';

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 50;

function clampLimit(limit: number | undefined): number {
	const value = limit ?? DEFAULT_LIMIT;
	return Math.min(Math.max(1, value), MAX_LIMIT);
}

function scoreCatalogEntry(entry: CatalogMcpSearchIndexEntry, tokens: string[]): number {
	const title = entry.title.toLowerCase();
	const description = entry.description.toLowerCase();
	const slug = entry.slug.toLowerCase();
	const excerpt = entry.excerpt.toLowerCase();
	let score = 0;
	for (const token of tokens) {
		if (title.includes(token)) score += 4;
		if (slug.includes(token)) score += 3;
		if (description.includes(token)) score += 2;
		if (excerpt.includes(token)) score += 1;
	}
	return score;
}

function listingHitFromIndexEntry(
	entry: CatalogMcpSearchIndexEntry,
	siteUrl: string
): CatalogListingSearchHit {
	const owner = entry.ownerUsername ?? 'openquok';
	const url =
		entry.kind === 'playbook'
			? absolutePlaybookListingUrl(siteUrl, owner, entry.slug)
			: absoluteBuildingBlockListingUrl(siteUrl, owner, entry.slug);
	return {
		kind: entry.kind === 'playbook' ? 'playbook' : 'building_block',
		title: entry.title,
		slug: entry.slug,
		excerpt: entry.excerpt || null,
		url,
		isOfficial: owner === 'openquok',
		category: entry.categorySlug ? { name: entry.categorySlug, slug: entry.categorySlug } : null,
		tags: entry.tagSlugs.map((slug) => ({ name: slug, slug }))
	};
}

function buildBacklinksHitFromIndexEntry(
	entry: CatalogMcpSearchIndexEntry,
	siteUrl: string
): CatalogBuildBacklinksSearchHit {
	return {
		title: entry.title,
		slug: entry.slug,
		shortDescription: entry.excerpt || null,
		url: absoluteBuildBacklinksSiteUrl(siteUrl, entry.slug),
		domainRating: null,
		domainAuthority: null,
		category: entry.categorySlug ? { name: entry.categorySlug, slug: entry.categorySlug } : null,
		tagSlugs: [...entry.tagSlugs]
	};
}

export function searchCatalogListingIndex(
	kind: 'playbook' | 'building_block',
	entries: CatalogMcpSearchIndexEntry[],
	query: string,
	siteUrl: string,
	limit?: number
): CatalogListingSearchHit[] {
	const tokens = tokenizeSearchQuery(query);
	if (!tokens.length) return [];

	const max = clampLimit(limit);
	const hits: Array<{ hit: CatalogListingSearchHit; score: number }> = [];

	for (const entry of entries) {
		if (entry.kind !== kind) continue;
		const score = scoreCatalogEntry(entry, tokens);
		if (score <= 0) continue;
		hits.push({ hit: listingHitFromIndexEntry(entry, siteUrl), score });
	}

	hits.sort((a, b) => b.score - a.score || a.hit.title.localeCompare(b.hit.title));
	return hits.slice(0, max).map((row) => row.hit);
}

export function searchBuildBacklinksCatalogIndex(
	entries: CatalogMcpSearchIndexEntry[],
	query: string,
	siteUrl: string,
	limit?: number
): CatalogBuildBacklinksSearchHit[] {
	const tokens = tokenizeSearchQuery(query);
	if (!tokens.length) return [];

	const max = clampLimit(limit);
	const hits: Array<{ hit: CatalogBuildBacklinksSearchHit; score: number }> = [];

	for (const entry of entries) {
		if (entry.kind !== 'build_backlinks') continue;
		const score = scoreCatalogEntry(entry, tokens);
		if (score <= 0) continue;
		hits.push({ hit: buildBacklinksHitFromIndexEntry(entry, siteUrl), score });
	}

	hits.sort((a, b) => b.score - a.score || a.hit.title.localeCompare(b.hit.title));
	return hits.slice(0, max).map((row) => row.hit);
}

export function listCatalogIndexSlugs(
	entries: CatalogMcpSearchIndexEntry[],
	kind: CatalogMcpSearchIndexKind
): string[] {
	return entries.filter((entry) => entry.kind === kind).map((entry) => entry.slug);
}