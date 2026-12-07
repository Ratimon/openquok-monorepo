/** Tool names exposed on the public web origin (HTTP `/mcp` and WebMCP). */
export const WEB_ORIGIN_MCP_TOOL_IDS = [
	'search_docs',
	'read_page',
	'get_site_overview',
	'submit_feedback',
	'search_playbooks',
	'search_building_blocks',
	'get_listing',
	'search_build_backlinks_sites',
	'get_build_backlinks_site',
	'get_pricing_summary',
	'list_compare_pages',
	'list_alternatives_pages'
] as const;

export type WebOriginMcpToolId = (typeof WEB_ORIGIN_MCP_TOOL_IDS)[number];