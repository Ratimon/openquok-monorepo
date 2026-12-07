import bundledSearchIndex from './generated/searchIndex.json';
import type {
	CatalogMcpSearchIndexEntry,
	CatalogMcpSearchIndexFile
} from './catalogSearchIndex.types';

let cached: CatalogMcpSearchIndexEntry[] | null = null;

function parseIndexFile(parsed: CatalogMcpSearchIndexFile): CatalogMcpSearchIndexEntry[] {
	return Array.isArray(parsed.entries) ? parsed.entries : [];
}

/** Loaded from the generated JSON bundle (safe in browser and SSR). */
export function loadCatalogSearchIndex(): CatalogMcpSearchIndexEntry[] {
	if (cached) return cached;
	cached = parseIndexFile(bundledSearchIndex as CatalogMcpSearchIndexFile);
	return cached;
}

/** @internal test helper */
export function resetCatalogSearchIndexCacheForTests(): void {
	cached = null;
}