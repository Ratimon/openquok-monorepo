/**
 * Intent-based tool and parameter copy for web-origin MCP (HTTP `/mcp` and WebMCP).
 * Keep HTTP MCP and in-browser registrations in sync by importing from here.
 */

export const webOriginDocsMcpToolDescriptions = {
	search_docs: 'Find documentation pages by topic or keywords.',
	read_page: 'Read one documentation page as markdown.',
	get_site_overview: 'Get the map of product links and documentation sections.',
	submit_feedback: 'Send documentation feedback and get a link to open a GitHub issue.'
} as const;

export const webOriginCatalogMcpToolDescriptions = {
	search_playbooks: 'Find marketing playbooks by keywords, category, or tags.',
	search_building_blocks: 'Find skills, MCP servers, and other extensions for agents.',
	get_listing: 'Get full details for one playbook or building block from the hubs.',
	search_build_backlinks_sites: 'Find backlink and directory opportunities for SEO.',
	get_build_backlinks_site:
		'Get full details for one Build Backlinks site, including placement options.',
	get_pricing_summary: 'See OpenQuok plan prices and how many comparison pages exist.',
	list_compare_pages: 'List OpenQuok vs competitor comparison page URLs.',
	list_alternatives_pages:
		'List competitor alternatives directory pages (e.g. Buffer alternatives) with links to OpenQuok compare pages.'
} as const;

export const webOriginPseoMcpToolDescriptions = {
	navigate_to_page: 'Open a public page on this site in the browser (hubs, channels, docs, pricing).',
	list_public_channels: 'List social and directory channels OpenQuok supports.',
	get_public_channel: 'Get overview content for one channel page.',
	list_agent_integrations: 'List AI agents and clients that integrate with OpenQuok.',
	get_public_page_context:
		'Summarize the page the user is viewing and suggest useful follow-up searches.'
} as const;

export const webOriginMcpParamDescriptions = {
	query: 'Words to search for.',
	limit: 'Maximum number of results.',
	categorySlug: 'Hub category from the page URL (e.g. growth).',
	tagSlugs: 'Hub tags from the page URL; any tag can match.',
	extensionType:
		'Limit to skills only, MCP servers only, both, official listings, or leave open for all.',
	listingSlug: 'Hub URL key for the listing (from /playbooks/… or /building-blocks/…).',
	listingKind:
		'Whether to load a playbook, a building block, or try either when unsure (default either).',
	buildBacklinksSiteKey: 'Hub URL key for the site (from /build-backlinks/…, e.g. peerpush).',
	sort: 'How to order results (default: highest domain rating first).',
	pricingPeriod: 'Show monthly or yearly prices (default monthly).',
	productLine: 'Social scheduling plans, directory plans, or both (default both).',
	compareCategory: 'Social scheduling comparisons, directory comparisons, or all.',
	docsLanguage: 'Language code such as en or es; omit to search every locale.',
	docsPath: 'Documentation path or full /docs/… URL.',
	feedbackPath: 'Documentation page the note is about.',
	feedbackMessage: 'What to improve or correct.',
	navigatePath: 'Path on this site or full URL (e.g. /pricing or /channels/linkedin).',
	channelKey: 'Channel URL key (e.g. x, linkedin).',
	agentChannelFilter: 'Only agents that support this channel (e.g. tiktok).'
} as const;

export const WEB_ORIGIN_MCP_SERVER_INSTRUCTIONS =
	'Read-only tools on the OpenQuok website: search and read docs, browse marketing playbooks and extensions, ' +
	'explore Build Backlinks opportunities, check pricing, list comparison pages, and list alternatives directory pages. ' +
	'For scheduling and workspace automation, use the product MCP on the API host with an API key.';