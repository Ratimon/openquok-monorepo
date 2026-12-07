import { describe, expect, it } from 'vitest';

import { executeListAlternativesPages } from './alternativesToolExecutors';
import { createServerCatalogMcpDeps } from './createCatalogMcpDeps';

const SITE = 'https://www.example.test';

describe('executeListAlternativesPages', () => {
	const deps = createServerCatalogMcpDeps(SITE);

	it('returns hub URL and alternatives detail pages when category is omitted', () => {
		const result = executeListAlternativesPages({}, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.category).toBe('all');
		expect(result.data.hubUrl).toBe('https://www.example.test/alternatives');
		expect(result.data.pages.length).toBeGreaterThan(5);
		const adaptlypost = result.data.pages.find((p) => p.targetSlug === 'adaptlypost');
		expect(adaptlypost?.url).toBe('https://www.example.test/alternatives/adaptlypost');
		expect(adaptlypost?.openquokCompareUrl).toBe(
			'https://www.example.test/compare/openquok/adaptlypost'
		);
	});

	it('scopes to social_scheduling when requested', () => {
		const all = executeListAlternativesPages({}, deps);
		const social = executeListAlternativesPages({ category: 'social_scheduling' }, deps);
		expect(all.ok && social.ok).toBe(true);
		if (!all.ok || !social.ok) return;
		expect(social.data.pages.length).toBeLessThan(all.data.pages.length);
		expect(social.data.category).toBe('social_scheduling');
		expect(social.data.pages.every((p) => p.productCategory === 'social_scheduling')).toBe(true);
	});
});