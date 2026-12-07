import { PAID_SUBSCRIPTION_TIERS } from 'openquok-common';

import {
	executeGetPricingSummary,
	executeListAlternativesPages,
	executeListComparePages
} from '$lib/catalog-mcp';
import { createServerCatalogMcpDeps } from '$lib/catalog-mcp/createCatalogMcpDeps';
import { loadCatalogSearchIndex } from '$lib/catalog-mcp/loadCatalogSearchIndex';
import { listCatalogIndexSlugs } from '$lib/catalog-mcp/searchCatalogIndex';
import { tierDisplayName } from '$lib/billing';

import { createServerDocsToolDeps, executeSearchDocs } from './docsToolExecutors';
import { loadDocsSearchIndex } from './loadDocsSearchIndex';
import type { DocsMcpSearchIndexEntry } from './searchIndex.types';

const SEARCH_STOPWORDS = new Set([
	'about',
	'and',
	'for',
	'from',
	'how',
	'into',
	'openquok',
	'the',
	'this',
	'with',
	'your'
]);

export type WebOriginMcpEvalCase = {
	id: string;
	slug: string;
	query: string;
};

export type WebOriginMcpEvalFailure = {
	id: string;
	message: string;
};

const EVAL_SITE_URL = 'https://www.openquok.com';

export function pickTitleProbeToken(title: string): string | null {
	const tokens = title
		.toLowerCase()
		.replace(/[^a-z0-9\s-]/g, ' ')
		.split(/\s+/)
		.map((t) => t.trim())
		.filter((t) => t.length >= 4 && !SEARCH_STOPWORDS.has(t));
	return tokens[0] ?? null;
}

function pickSlugProbeToken(slug: string): string | null {
	const segments = slug.split('/').filter(Boolean);
	for (let index = segments.length - 1; index >= 0; index -= 1) {
		const parts = segments[index].split('-');
		const candidates = parts
			.map((part) => part.toLowerCase())
			.filter((part) => part.length >= 4 && !SEARCH_STOPWORDS.has(part));
		candidates.sort((a, b) => b.length - a.length);
		if (candidates[0]) return candidates[0];
	}
	return null;
}

export function pickSearchProbeForEntry(entry: { slug: string; title: string }): string | null {
	return pickSlugProbeToken(entry.slug) ?? pickTitleProbeToken(entry.title);
}

export function buildDocsSearchEvalCases(
	entries: DocsMcpSearchIndexEntry[] = loadDocsSearchIndex()
): WebOriginMcpEvalCase[] {
	const cases: WebOriginMcpEvalCase[] = [];
	for (const entry of entries) {
		if (!entry.slug || entry.locale !== 'en') continue;
		const query = pickSearchProbeForEntry(entry);
		if (!query) continue;
		cases.push({
			id: `docs:${entry.slug}`,
			slug: entry.slug,
			query
		});
	}
	return cases;
}

export function buildCatalogSlugCoverage(): {
	playbookSlugs: string[];
	buildingBlockSlugs: string[];
	buildBacklinksSlugs: string[];
} {
	const entries = loadCatalogSearchIndex();
	return {
		playbookSlugs: listCatalogIndexSlugs(entries, 'playbook'),
		buildingBlockSlugs: listCatalogIndexSlugs(entries, 'building_block'),
		buildBacklinksSlugs: listCatalogIndexSlugs(entries, 'build_backlinks')
	};
}

export function runDocsSearchEvals(
	cases: WebOriginMcpEvalCase[] = buildDocsSearchEvalCases(),
	siteUrl = EVAL_SITE_URL
): WebOriginMcpEvalFailure[] {
	const deps = createServerDocsToolDeps(siteUrl);
	const failures: WebOriginMcpEvalFailure[] = [];

	for (const evalCase of cases) {
		const result = executeSearchDocs({ query: evalCase.query }, deps);
		if (!result.ok) {
			failures.push({
				id: evalCase.id,
				message: `search_docs failed: ${result.message}`
			});
			continue;
		}
		const topSlugs = result.data.results.slice(0, 12).map((row) => row.slug);
		if (!topSlugs.includes(evalCase.slug)) {
			failures.push({
				id: evalCase.id,
				message: `search_docs("${evalCase.query}") did not rank slug ${evalCase.slug} in top results`
			});
		}
	}

	return failures;
}

export function runCatalogIndexCoverageEval(): WebOriginMcpEvalFailure[] {
	const failures: WebOriginMcpEvalFailure[] = [];
	const { playbookSlugs, buildingBlockSlugs, buildBacklinksSlugs } = buildCatalogSlugCoverage();

	if (buildingBlockSlugs.length === 0) {
		failures.push({
			id: 'catalog:building-blocks-empty',
			message: 'catalog MCP index has no building_block slugs'
		});
	}
	if (playbookSlugs.length === 0) {
		failures.push({
			id: 'catalog:playbooks-empty',
			message: 'catalog MCP index has no playbook slugs'
		});
	}
	if (buildBacklinksSlugs.length === 0) {
		failures.push({
			id: 'catalog:build-backlinks-empty',
			message: 'catalog MCP index has no build_backlinks slugs'
		});
	}

	const unique = new Set([
		...playbookSlugs,
		...buildingBlockSlugs,
		...buildBacklinksSlugs
	]);
	if (unique.size !== playbookSlugs.length + buildingBlockSlugs.length + buildBacklinksSlugs.length) {
		failures.push({
			id: 'catalog:slug-collision',
			message: 'catalog MCP index has duplicate slugs across kinds'
		});
	}

	if (!buildingBlockSlugs.includes('openquok-core')) {
		failures.push({
			id: 'catalog:openquok-core-missing',
			message: 'catalog index missing openquok-core building block'
		});
	}
	if (!buildBacklinksSlugs.includes('peerpush')) {
		failures.push({
			id: 'catalog:peerpush-missing',
			message: 'catalog index missing peerpush build-backlinks site'
		});
	}

	return failures;
}

export function runPricingSummaryEval(
	siteUrl = EVAL_SITE_URL
): WebOriginMcpEvalFailure[] {
	const deps = createServerCatalogMcpDeps(siteUrl);
	const result = executeGetPricingSummary({ period: 'MONTHLY', productLine: 'all' }, deps);
	const failures: WebOriginMcpEvalFailure[] = [];

	if (!result.ok) {
		failures.push({
			id: 'pricing:summary',
			message: result.message
		});
		return failures;
	}

	const tierNames = new Set(result.data.plans.map((plan) => plan.tier));
	for (const tier of PAID_SUBSCRIPTION_TIERS) {
		if (!tierNames.has(tier)) {
			failures.push({
				id: `pricing:tier-${tier}`,
				message: `get_pricing_summary missing tier ${tier}`
			});
		}
	}

	const displayNames = result.data.plans.map((plan) => plan.name);
	for (const expected of ['Solo', 'Team', 'Ultimate', tierDisplayName('MAX')]) {
		if (!displayNames.includes(expected)) {
			failures.push({
				id: `pricing:name-${expected}`,
				message: `get_pricing_summary missing display name ${expected}`
			});
		}
	}

	if (result.data.compareRowCount <= 0) {
		failures.push({
			id: 'pricing:compare-rows',
			message: 'get_pricing_summary compareRowCount must be > 0'
		});
	}

	return failures;
}

export function runComparePagesEval(siteUrl = EVAL_SITE_URL): WebOriginMcpEvalFailure[] {
	const deps = createServerCatalogMcpDeps(siteUrl);
	const result = executeListComparePages({}, deps);
	if (!result.ok) {
		return [{ id: 'compare:list', message: result.message }];
	}
	if (result.data.pairs.length === 0) {
		return [{ id: 'compare:empty', message: 'list_compare_pages returned no pairs' }];
	}
	return [];
}

export function runAlternativesPagesEval(siteUrl = EVAL_SITE_URL): WebOriginMcpEvalFailure[] {
	const deps = createServerCatalogMcpDeps(siteUrl);
	const result = executeListAlternativesPages({}, deps);
	if (!result.ok) {
		return [{ id: 'alternatives:list', message: result.message }];
	}
	if (result.data.pages.length === 0) {
		return [{ id: 'alternatives:empty', message: 'list_alternatives_pages returned no pages' }];
	}
	if (!result.data.hubUrl.endsWith('/alternatives')) {
		return [
			{
				id: 'alternatives:hub',
				message: `list_alternatives_pages hubUrl must end with /alternatives (got ${result.data.hubUrl})`
			}
		];
	}
	return [];
}

const PINNED_DOCS_SEARCH_EVALS: WebOriginMcpEvalCase[] = [
	{ id: 'docs:mcp-intro', slug: 'getting-started-for-mcp', query: 'MCP setup' },
	{ id: 'docs:webmcp', slug: 'configuration-web/webmcp', query: 'webmcp' },
	{ id: 'docs:marketing-mcp', slug: 'configuration-web/marketing-mcp-tools', query: 'playbooks' },
	{ id: 'docs:channels-connect', slug: 'channels/connect', query: 'connect channel' }
];

export function runAllWebOriginMcpEvals(options?: {
	docsCaseLimit?: number;
	siteUrl?: string;
	includeGeneratedDocsCases?: boolean;
}): WebOriginMcpEvalFailure[] {
	const siteUrl = options?.siteUrl ?? EVAL_SITE_URL;
	const generated =
		options?.includeGeneratedDocsCases === true
			? buildDocsSearchEvalCases().slice(0, options?.docsCaseLimit ?? 40)
			: [];
	const docsCases = [...PINNED_DOCS_SEARCH_EVALS, ...generated];

	return [
		...runDocsSearchEvals(docsCases, siteUrl),
		...runCatalogIndexCoverageEval(),
		...runPricingSummaryEval(siteUrl),
		...runComparePagesEval(siteUrl),
		...runAlternativesPagesEval(siteUrl)
	];
}