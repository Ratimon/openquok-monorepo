import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import {
	createServerCatalogMcpDeps,
	executeGetBuildBacklinksSite,
	executeGetListing,
	executeGetPricingSummary,
	executeListAlternativesPages,
	executeListComparePages,
	executeSearchBuildBacklinksSites,
	executeSearchBuildingBlocks,
	executeSearchPlaybooks
} from '$lib/catalog-mcp';

import {
	WEB_ORIGIN_MCP_SERVER_INSTRUCTIONS,
	webOriginCatalogMcpToolDescriptions,
	webOriginDocsMcpToolDescriptions,
	webOriginMcpParamDescriptions
} from '$lib/mcp/webOriginMcpToolCopy';

import {
	createServerDocsToolDeps,
	executeGetSiteOverview,
	executeReadPage,
	executeSearchDocs,
	executeSubmitFeedback
} from './docsToolExecutors';
import { docsToolResultToMcp } from './mcpJsonResult';

export type DocsMcpServerDeps = {
	siteUrl: string;
};

export function createDocsMcpServer(deps: DocsMcpServerDeps): McpServer {
	const docsDeps = createServerDocsToolDeps(deps.siteUrl);
	const catalogDeps = createServerCatalogMcpDeps(deps.siteUrl);
	const p = webOriginMcpParamDescriptions;
	const server = new McpServer(
		{ name: 'openquok-web', version: '1.0.0' },
		{ instructions: WEB_ORIGIN_MCP_SERVER_INSTRUCTIONS }
	);

	server.registerTool(
		'search_docs',
		{
			description: webOriginDocsMcpToolDescriptions.search_docs,
			inputSchema: {
				query: z.string().min(1).describe(p.query),
				language: z.string().optional().describe(p.docsLanguage)
			}
		},
		async ({ query, language }) =>
			docsToolResultToMcp(executeSearchDocs({ query, language }, docsDeps))
	);

	server.registerTool(
		'read_page',
		{
			description: webOriginDocsMcpToolDescriptions.read_page,
			inputSchema: {
				path: z.string().min(1).describe(p.docsPath)
			}
		},
		async ({ path }) => docsToolResultToMcp(await executeReadPage({ path }, docsDeps))
	);

	server.registerTool(
		'get_site_overview',
		{
			description: webOriginDocsMcpToolDescriptions.get_site_overview
		},
		async () => docsToolResultToMcp(await executeGetSiteOverview(docsDeps))
	);

	server.registerTool(
		'submit_feedback',
		{
			description: webOriginDocsMcpToolDescriptions.submit_feedback,
			inputSchema: {
				path: z.string().min(1).describe(p.feedbackPath),
				message: z.string().min(1).describe(p.feedbackMessage)
			}
		},
		async ({ path, message }) => {
			console.info('[docs-mcp] submit_feedback', { path, messageLength: message.length });
			return docsToolResultToMcp(executeSubmitFeedback({ path, message }, docsDeps));
		}
	);

	server.registerTool(
		'search_playbooks',
		{
			description: webOriginCatalogMcpToolDescriptions.search_playbooks,
			inputSchema: {
				query: z.string().optional().describe(p.query),
				limit: z.number().int().min(1).max(50).optional().describe(p.limit),
				categorySlug: z.string().optional().describe(p.categorySlug),
				tagSlugs: z.array(z.string()).optional().describe(p.tagSlugs)
			}
		},
		async (input) => docsToolResultToMcp(await executeSearchPlaybooks(input, catalogDeps))
	);

	server.registerTool(
		'search_building_blocks',
		{
			description: webOriginCatalogMcpToolDescriptions.search_building_blocks,
			inputSchema: {
				query: z.string().optional().describe(p.query),
				limit: z.number().int().min(1).max(50).optional().describe(p.limit),
				categorySlug: z.string().optional().describe(p.categorySlug),
				tagSlugs: z.array(z.string()).optional().describe(p.tagSlugs),
				extensionType: z.string().optional().describe(p.extensionType)
			}
		},
		async (input) => docsToolResultToMcp(await executeSearchBuildingBlocks(input, catalogDeps))
	);

	server.registerTool(
		'get_listing',
		{
			description: webOriginCatalogMcpToolDescriptions.get_listing,
			inputSchema: {
				slug: z.string().min(1).describe(p.listingSlug),
				kind: z
					.enum(['playbook', 'building_block', 'auto'])
					.optional()
					.describe(p.listingKind)
			}
		},
		async (input) => docsToolResultToMcp(await executeGetListing(input, catalogDeps))
	);

	server.registerTool(
		'search_build_backlinks_sites',
		{
			description: webOriginCatalogMcpToolDescriptions.search_build_backlinks_sites,
			inputSchema: {
				query: z.string().optional().describe(p.query),
				limit: z.number().int().min(1).max(50).optional().describe(p.limit),
				categorySlug: z.string().optional().describe(p.categorySlug),
				tagSlugs: z.array(z.string()).optional().describe(p.tagSlugs),
				sort: z.string().optional().describe(p.sort)
			}
		},
		async (input) =>
			docsToolResultToMcp(await executeSearchBuildBacklinksSites(input, catalogDeps))
	);

	server.registerTool(
		'get_build_backlinks_site',
		{
			description: webOriginCatalogMcpToolDescriptions.get_build_backlinks_site,
			inputSchema: {
				slug: z.string().min(1).describe(p.buildBacklinksSiteKey)
			}
		},
		async ({ slug }) =>
			docsToolResultToMcp(await executeGetBuildBacklinksSite({ slug }, catalogDeps))
	);

	server.registerTool(
		'get_pricing_summary',
		{
			description: webOriginCatalogMcpToolDescriptions.get_pricing_summary,
			inputSchema: {
				period: z.string().optional().describe(p.pricingPeriod),
				productLine: z.string().optional().describe(p.productLine)
			}
		},
		async (input) => docsToolResultToMcp(executeGetPricingSummary(input, catalogDeps))
	);

	server.registerTool(
		'list_compare_pages',
		{
			description: webOriginCatalogMcpToolDescriptions.list_compare_pages,
			inputSchema: {
				category: z.string().optional().describe(p.compareCategory)
			}
		},
		async (input) => docsToolResultToMcp(executeListComparePages(input, catalogDeps))
	);

	server.registerTool(
		'list_alternatives_pages',
		{
			description: webOriginCatalogMcpToolDescriptions.list_alternatives_pages,
			inputSchema: {
				category: z.string().optional().describe(p.compareCategory)
			}
		},
		async (input) => docsToolResultToMcp(executeListAlternativesPages(input, catalogDeps))
	);

	return server;
}