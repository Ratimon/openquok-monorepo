import bundledSearchIndex from './generated/searchIndex.json';
import type { DocsMcpSearchIndexEntry, DocsMcpSearchIndexFile } from './searchIndex.types';

let cached: DocsMcpSearchIndexEntry[] | null = null;

function parseSearchIndexFile(parsed: DocsMcpSearchIndexFile): DocsMcpSearchIndexEntry[] {
	return Array.isArray(parsed.entries) ? parsed.entries : [];
}

/** Loaded from the generated JSON bundle (safe in browser and SSR). */
export function loadDocsSearchIndex(): DocsMcpSearchIndexEntry[] {
	if (cached) return cached;
	cached = parseSearchIndexFile(bundledSearchIndex as DocsMcpSearchIndexFile);
	return cached;
}

/** @internal test helper */
export function resetDocsSearchIndexCacheForTests(): void {
	cached = null;
}