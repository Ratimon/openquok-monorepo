import { describe, expect, it } from 'vitest';

import { getRawContent } from '$lib/docs/content';
import { docsConfig } from '$lib/docs/constants';
import { buildLlmsTxt } from '$lib/docs/utils/site/buildLlmsTxt';

import {
	createServerDocsToolDeps,
	executeGetSiteOverview,
	executeReadPage,
	executeSearchDocs,
	executeSubmitFeedback
} from './docsToolExecutors';

const SITE = 'https://docs.example.test';

describe('docsToolExecutors (server deps)', () => {
	const deps = createServerDocsToolDeps(SITE);

	it('executeSearchDocs returns ranked hits', () => {
		const result = executeSearchDocs({ query: 'MCP setup' }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.results.length).toBeGreaterThan(0);
		expect(result.data.results.some((r) => r.slug.includes('getting-started-for-mcp'))).toBe(true);
	});

	it('executeReadPage matches getRawContent for a slug', async () => {
		const slug = 'getting-started-for-mcp';
		const expected = await getRawContent(slug);
		const result = await executeReadPage({ path: slug }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.markdown).toBe(expected);
		expect(result.data.url).toBe(`${SITE}/docs/${slug}`);
	});

	it('executeGetSiteOverview matches buildLlmsTxt', async () => {
		const expectedBody = await buildLlmsTxt(SITE);
		const result = await executeGetSiteOverview(deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.body).toBe(expectedBody);
		expect(result.data.siteUrl).toBe(SITE);
	});

	it('executeSubmitFeedback builds a GitHub issue URL', () => {
		const result = executeSubmitFeedback(
			{ path: '/docs/foo', message: 'Needs an example' },
			deps
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.githubIssueUrl).toContain(
			docsConfig.site.social!.github!.replace(/\/?$/, '/issues/new')
		);
	});

	it('rejects empty search query', () => {
		const result = executeSearchDocs({ query: '   ' }, deps);
		expect(result.ok).toBe(false);
	});
});

describe('docsToolExecutors (browser fetch deps)', () => {
	it('executeReadPage uses getMarkdown dep', async () => {
		const deps = {
			...createServerDocsToolDeps(SITE),
			getMarkdown: async () => '# hello'
		};
		const result = await executeReadPage({ path: 'any-slug' }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.markdown).toBe('# hello');
	});
});