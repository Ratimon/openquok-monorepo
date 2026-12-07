import { describe, expect, it } from 'vitest';

import { loadCatalogSearchIndex } from './loadCatalogSearchIndex';
import { searchBuildBacklinksCatalogIndex, searchCatalogListingIndex } from './searchCatalogIndex';

const SITE = 'https://www.example.test';

describe('searchCatalogIndex', () => {
	const entries = loadCatalogSearchIndex();

	it('finds openquok-core by title token', () => {
		const hits = searchCatalogListingIndex('building_block', entries, 'openquok', SITE);
		expect(hits.some((hit) => hit.slug === 'openquok-core')).toBe(true);
	});

	it('finds peerpush in build-backlinks index', () => {
		const hits = searchBuildBacklinksCatalogIndex(entries, 'peerpush', SITE);
		expect(hits.some((hit) => hit.slug === 'peerpush')).toBe(true);
	});
});