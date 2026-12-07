import { describe, expect, it } from 'vitest';

import { executeListComparePages } from './compareToolExecutors';
import { createServerCatalogMcpDeps } from './createCatalogMcpDeps';

const SITE = 'https://www.example.test';

describe('executeListComparePages', () => {
	const deps = createServerCatalogMcpDeps(SITE);

	it('returns social and directory compare URLs when category is omitted', () => {
		const result = executeListComparePages({}, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.category).toBe('all');
		expect(result.data.pairs.length).toBeGreaterThan(5);
		expect(result.data.pairs[0]?.url).toMatch(/^https:\/\/www\.example\.test\/compare\//);
	});

	it('scopes to social_scheduling when requested', () => {
		const all = executeListComparePages({}, deps);
		const social = executeListComparePages({ category: 'social_scheduling' }, deps);
		expect(all.ok && social.ok).toBe(true);
		if (!all.ok || !social.ok) return;
		expect(social.data.pairs.length).toBeLessThan(all.data.pairs.length);
		expect(social.data.category).toBe('social_scheduling');
	});
});