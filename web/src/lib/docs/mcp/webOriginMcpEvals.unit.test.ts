import { describe, expect, it } from 'vitest';

import {
	buildDocsSearchEvalCases,
	buildCatalogSlugCoverage,
	pickTitleProbeToken,
	runAllWebOriginMcpEvals,
	runCatalogIndexCoverageEval,
	runComparePagesEval,
	runDocsSearchEvals,
	runPricingSummaryEval
} from './webOriginMcpEvals';

describe('webOriginMcpEvals', () => {
	it('pickTitleProbeToken skips stopwords', () => {
		expect(pickTitleProbeToken('MCP Client Setup')).toBe('client');
		expect(pickTitleProbeToken('The OpenQuok Documentation')).toBe('documentation');
	});

	it('buildDocsSearchEvalCases covers core MCP docs slugs', () => {
		const cases = buildDocsSearchEvalCases();
		expect(cases.length).toBeGreaterThan(20);
		expect(cases.some((c) => c.slug === 'getting-started-for-mcp')).toBe(true);
		expect(cases.some((c) => c.slug === 'configuration-web/webmcp')).toBe(true);
	});

	it('runDocsSearchEvals finds indexed pages by title token', () => {
		const pinned = buildDocsSearchEvalCases().filter((c) =>
			['getting-started-for-mcp', 'configuration-web/marketing-mcp-tools'].includes(c.slug)
		);
		expect(pinned.length).toBe(2);
		const failures = runDocsSearchEvals(pinned);
		expect(failures).toEqual([]);
	});

	it('catalog index lists hub JSON slugs', () => {
		const coverage = buildCatalogSlugCoverage();
		expect(coverage.buildingBlockSlugs).toContain('openquok-core');
		expect(coverage.playbookSlugs.length).toBeGreaterThan(0);
		expect(coverage.buildBacklinksSlugs).toContain('peerpush');
		expect(runCatalogIndexCoverageEval()).toEqual([]);
	});

	it('pricing summary includes paid tiers and display names', () => {
		expect(runPricingSummaryEval()).toEqual([]);
	});

	it('compare index is non-empty', () => {
		expect(runComparePagesEval()).toEqual([]);
	});

	it('runAllWebOriginMcpEvals passes the default smoke slice', () => {
		const failures = runAllWebOriginMcpEvals();
		expect(failures, failures.map((f) => `${f.id}: ${f.message}`).join('\n')).toEqual([]);
	});
});