import { getRawContent } from '$lib/docs/content';
import { docsConfig } from '$lib/docs/constants';
import { absoluteDocsUrl, docsMarkdownPath, docsPagePath } from '$lib/docs/utils/site/docShareUrls';
import { buildLlmsTxt } from '$lib/docs/utils/site/buildLlmsTxt';

import { buildDocsFeedbackGithubIssueUrl } from './buildDocsFeedbackGithubIssueUrl';
import { loadDocsSearchIndex } from './loadDocsSearchIndex';
import { normalizeDocPageRef } from './normalizeDocPageRef';
import { searchDocsIndex, type DocsSearchHit } from './searchDocs';

export type DocsToolExecutorDeps = {
	siteUrl: string;
	loadSearchIndex: typeof loadDocsSearchIndex;
	getMarkdown: (slug: string, locale?: string) => Promise<string>;
	getLlmsBody: (siteUrl: string) => Promise<string>;
	githubRepoUrl: string;
};

export type DocsToolFailure = { ok: false; message: string };
export type DocsToolSuccess<T extends Record<string, unknown>> = { ok: true; data: T };
export type DocsToolResult<T extends Record<string, unknown>> =
	| DocsToolSuccess<T>
	| DocsToolFailure;

export function createServerDocsToolDeps(siteUrl: string): DocsToolExecutorDeps {
	return {
		siteUrl,
		loadSearchIndex: loadDocsSearchIndex,
		getMarkdown: getRawContent,
		getLlmsBody: (origin) => buildLlmsTxt(origin),
		githubRepoUrl: docsConfig.site.social?.github ?? ''
	};
}

export function createBrowserDocsToolDeps(siteUrl: string): DocsToolExecutorDeps {
	return {
		siteUrl,
		loadSearchIndex: loadDocsSearchIndex,
		getMarkdown: async (slug, locale) => {
			const path = docsMarkdownPath(slug, locale);
			const response = await fetch(path);
			if (!response.ok) return '';
			return response.text();
		},
		getLlmsBody: async () => {
			const response = await fetch('/llms.txt');
			if (!response.ok) return '';
			return response.text();
		},
		githubRepoUrl: docsConfig.site.social?.github ?? ''
	};
}

export function executeSearchDocs(
	input: { query: string; language?: string },
	deps: DocsToolExecutorDeps
): DocsToolResult<{ query: string; results: DocsSearchHit[] }> {
	const query = input.query?.trim() ?? '';
	if (!query) {
		return { ok: false, message: 'query is required' };
	}
	const entries = deps.loadSearchIndex();
	const results = searchDocsIndex(entries, query, deps.siteUrl, input.language);
	return { ok: true, data: { query, results } };
}

export async function executeReadPage(
	input: { path: string },
	deps: DocsToolExecutorDeps
): Promise<
	DocsToolResult<{
		path: string;
		slug: string;
		locale: string;
		url: string;
		markdown: string;
	}>
> {
	const path = input.path?.trim() ?? '';
	if (!path) {
		return { ok: false, message: 'path is required' };
	}
	const { slug, locale } = normalizeDocPageRef(path);
	const markdown = await deps.getMarkdown(slug, locale);
	if (!markdown.trim()) {
		return { ok: false, message: `No documentation found for path: ${path}` };
	}
	const resolvedLocale = locale ?? docsConfig.i18n?.defaultLocale ?? 'en';
	return {
		ok: true,
		data: {
			path,
			slug,
			locale: resolvedLocale,
			url: absoluteDocsUrl(docsPagePath(slug, locale), deps.siteUrl),
			markdown
		}
	};
}

export async function executeGetSiteOverview(
	deps: DocsToolExecutorDeps
): Promise<DocsToolResult<{ siteUrl: string; body: string }>> {
	const body = await deps.getLlmsBody(deps.siteUrl);
	return { ok: true, data: { siteUrl: deps.siteUrl, body } };
}

export function executeSubmitFeedback(
	input: { path: string; message: string },
	deps: DocsToolExecutorDeps
): DocsToolResult<{
	path: string;
	message: string;
	logged: boolean;
	githubIssueUrl: string | null;
}> {
	const path = input.path?.trim() ?? '';
	const message = input.message?.trim() ?? '';
	if (!path) {
		return { ok: false, message: 'path is required' };
	}
	if (!message) {
		return { ok: false, message: 'message is required' };
	}
	const githubIssueUrl = buildDocsFeedbackGithubIssueUrl(deps.githubRepoUrl, path, message);
	return {
		ok: true,
		data: {
			path,
			message,
			logged: true,
			githubIssueUrl
		}
	};
}