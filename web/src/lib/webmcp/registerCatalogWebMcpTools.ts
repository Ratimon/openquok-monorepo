import {
	createBrowserCatalogMcpDeps,
	executeGetBuildBacklinksSite,
	executeGetListing,
	executeGetPricingSummary,
	executeListAlternativesPages,
	executeListComparePages,
	executeSearchBuildBacklinksSites,
	executeSearchBuildingBlocks,
	executeSearchPlaybooks
} from '$lib/catalog-mcp';
import type { CatalogToolResult } from '$lib/catalog-mcp';
import { isDocsToolFailure } from '$lib/docs/mcp/mcpJsonResult';
import {
	webOriginCatalogMcpToolDescriptions,
	webOriginMcpParamDescriptions
} from '$lib/mcp/webOriginMcpToolCopy';
import { registerWebMcpToolDefinitions } from '$lib/webmcp/registerWebMcpTool.svelte';
import type { WebMcpToolDefinition } from '$lib/webmcp/types';

function catalogResultToWeb(
	result: CatalogToolResult<Record<string, unknown>>
): Record<string, unknown> | { error: string } {
	if (isDocsToolFailure(result)) {
		return { error: result.message };
	}
	return result.data;
}

function defineCatalogWebMcpTools(siteUrl: string): WebMcpToolDefinition[] {
	const deps = createBrowserCatalogMcpDeps(siteUrl);
	const p = webOriginMcpParamDescriptions;

	return [
		{
			name: 'search_playbooks',
			description: webOriginCatalogMcpToolDescriptions.search_playbooks,
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: p.query },
					limit: { type: 'number', description: p.limit },
					categorySlug: { type: 'string', description: p.categorySlug },
					tagSlugs: {
						type: 'array',
						items: { type: 'string' },
						description: p.tagSlugs
					}
				}
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const tagSlugs = Array.isArray(input.tagSlugs)
					? input.tagSlugs.filter((v): v is string => typeof v === 'string')
					: undefined;
				return catalogResultToWeb(
					await executeSearchPlaybooks(
						{
							query: typeof input.query === 'string' ? input.query : undefined,
							limit: typeof input.limit === 'number' ? input.limit : undefined,
							categorySlug:
								typeof input.categorySlug === 'string' ? input.categorySlug : undefined,
							tagSlugs
						},
						deps
					)
				);
			}
		},
		{
			name: 'search_building_blocks',
			description: webOriginCatalogMcpToolDescriptions.search_building_blocks,
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: p.query },
					limit: { type: 'number', description: p.limit },
					categorySlug: { type: 'string', description: p.categorySlug },
					tagSlugs: { type: 'array', items: { type: 'string' }, description: p.tagSlugs },
					extensionType: { type: 'string', description: p.extensionType }
				}
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const tagSlugs = Array.isArray(input.tagSlugs)
					? input.tagSlugs.filter((v): v is string => typeof v === 'string')
					: undefined;
				return catalogResultToWeb(
					await executeSearchBuildingBlocks(
						{
							query: typeof input.query === 'string' ? input.query : undefined,
							limit: typeof input.limit === 'number' ? input.limit : undefined,
							categorySlug:
								typeof input.categorySlug === 'string' ? input.categorySlug : undefined,
							tagSlugs,
							extensionType:
								typeof input.extensionType === 'string' ? input.extensionType : undefined
						},
						deps
					)
				);
			}
		},
		{
			name: 'get_listing',
			description: webOriginCatalogMcpToolDescriptions.get_listing,
			inputSchema: {
				type: 'object',
				properties: {
					slug: { type: 'string', description: p.listingSlug },
					kind: { type: 'string', description: p.listingKind }
				},
				required: ['slug']
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const slug = typeof input.slug === 'string' ? input.slug : '';
				const kindRaw = typeof input.kind === 'string' ? input.kind : 'auto';
				const kind =
					kindRaw === 'playbook' || kindRaw === 'building_block' || kindRaw === 'auto'
						? kindRaw
						: 'auto';
				return catalogResultToWeb(await executeGetListing({ slug, kind }, deps));
			}
		},
		{
			name: 'search_build_backlinks_sites',
			description: webOriginCatalogMcpToolDescriptions.search_build_backlinks_sites,
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: p.query },
					limit: { type: 'number', description: p.limit },
					categorySlug: { type: 'string', description: p.categorySlug },
					tagSlugs: { type: 'array', items: { type: 'string' }, description: p.tagSlugs },
					sort: { type: 'string', description: p.sort }
				}
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const tagSlugs = Array.isArray(input.tagSlugs)
					? input.tagSlugs.filter((v): v is string => typeof v === 'string')
					: undefined;
				return catalogResultToWeb(
					await executeSearchBuildBacklinksSites(
						{
							query: typeof input.query === 'string' ? input.query : undefined,
							limit: typeof input.limit === 'number' ? input.limit : undefined,
							categorySlug:
								typeof input.categorySlug === 'string' ? input.categorySlug : undefined,
							tagSlugs,
							sort: typeof input.sort === 'string' ? input.sort : undefined
						},
						deps
					)
				);
			}
		},
		{
			name: 'get_build_backlinks_site',
			description: webOriginCatalogMcpToolDescriptions.get_build_backlinks_site,
			inputSchema: {
				type: 'object',
				properties: {
					slug: { type: 'string', description: p.buildBacklinksSiteKey }
				},
				required: ['slug']
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				const slug = typeof input.slug === 'string' ? input.slug : '';
				return catalogResultToWeb(await executeGetBuildBacklinksSite({ slug }, deps));
			}
		},
		{
			name: 'get_pricing_summary',
			description: webOriginCatalogMcpToolDescriptions.get_pricing_summary,
			inputSchema: {
				type: 'object',
				properties: {
					period: { type: 'string', description: p.pricingPeriod },
					productLine: { type: 'string', description: p.productLine }
				}
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				return catalogResultToWeb(
					executeGetPricingSummary(
						{
							period: typeof input.period === 'string' ? input.period : undefined,
							productLine:
								typeof input.productLine === 'string' ? input.productLine : undefined
						},
						deps
					)
				);
			}
		},
		{
			name: 'list_compare_pages',
			description: webOriginCatalogMcpToolDescriptions.list_compare_pages,
			inputSchema: {
				type: 'object',
				properties: {
					category: { type: 'string', description: p.compareCategory }
				}
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				return catalogResultToWeb(
					executeListComparePages(
						{
							category: typeof input.category === 'string' ? input.category : undefined
						},
						deps
					)
				);
			}
		},
		{
			name: 'list_alternatives_pages',
			description: webOriginCatalogMcpToolDescriptions.list_alternatives_pages,
			inputSchema: {
				type: 'object',
				properties: {
					category: { type: 'string', description: p.compareCategory }
				}
			},
			annotations: { readOnlyHint: true },
			async execute(input) {
				return catalogResultToWeb(
					executeListAlternativesPages(
						{
							category: typeof input.category === 'string' ? input.category : undefined
						},
						deps
					)
				);
			}
		}
	];
}

/** Register PR2 catalog tools in the browser; same names and JSON as HTTP `/mcp`. */
export function registerCatalogWebMcpTools(siteUrl: string): () => void {
	return registerWebMcpToolDefinitions(defineCatalogWebMcpTools(siteUrl));
}