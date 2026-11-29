import type { PublicOpportunitiesNavTab } from '$lib/config/constants/config';
import {
	getRootPathPublicBuildBacklinks,
	getRootPathPublicBuildBacklinksCategories,
	getRootPathPublicBuildBacklinksCategory,
	getRootPathPublicBuildBacklinksTags
} from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import {
	getRootPathPublicBuildingBlocks,
	getRootPathPublicBuildingBlocksCategories,
	getRootPathPublicBuildingBlocksCategory,
	getRootPathPublicBuildingBlocksTags
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import {
	getRootPathPublicPlaybooks,
	getRootPathPublicPlaybooksCategories,
	getRootPathPublicPlaybooksCategory,
	getRootPathPublicPlaybooksTags
} from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { getRootPathPublicSkillBuilder } from '$lib/area-public/constants/getRootPathPublicTools';
import { route } from '$lib/utils/path';

export type PublicOpportunitiesNavLinkKey =
	| 'see-all'
	| 'categories'
	| 'tags'
	| 'skill-builder'
	| 'openquok-core'
	| 'skills'
	| 'mcp'
	| 'both';

export type PublicOpportunitiesNavLinkCatalogItem = {
	key: PublicOpportunitiesNavLinkKey;
	label: string;
	/** App path (leading slash), may include query string. */
	pathname: string;
	description: string;
};

export type PublicOpportunitiesNavCategoryCatalogItem = {
	label: string;
	slug: string;
	pathname: string;
	/** Shown inside the compact nav icon slot (emoji or single character). */
	glyph?: string;
	/** Footer-style icon when `glyph` is omitted (e.g. building-block type filters). */
	navIconKey?: PublicOpportunitiesNavLinkKey;
};

export type PublicOpportunitiesNavGroupCatalog = {
	heading: string;
	items: readonly PublicOpportunitiesNavCategoryCatalogItem[];
};

export type PublicOpportunitiesNavSectionCatalog = {
	id: PublicOpportunitiesNavTab;
	label: string;
	blurb: string;
	groups: readonly PublicOpportunitiesNavGroupCatalog[];
	footerLinks: readonly PublicOpportunitiesNavLinkCatalogItem[];
};

const buildingBlocksHub = route(getRootPathPublicBuildingBlocks());

/** Listing hub categories (aligned with `listing_categories` seed). */
const LISTING_HUB_CATEGORY_NAV: readonly Pick<
	PublicOpportunitiesNavCategoryCatalogItem,
	'label' | 'slug' | 'glyph'
>[] = [
	{ label: 'Creative & media', slug: 'creative-media', glyph: '🎨' },
	{ label: 'Analytics & metrics', slug: 'analytics-metrics', glyph: '📊' },
	{ label: 'Research & trends', slug: 'research-trends', glyph: '🔍' },
	{ label: 'Developer & releases', slug: 'developer-releases', glyph: '🚀' },
	{ label: 'Productivity & ops', slug: 'productivity-ops', glyph: '⚡' },
	{ label: 'Social publishing', slug: 'social-publishing', glyph: '📣' },
	{ label: 'Social growth', slug: 'social-growth', glyph: '📈' }
];

function listingHubCategoriesForPlaybooks(): PublicOpportunitiesNavCategoryCatalogItem[] {
	return LISTING_HUB_CATEGORY_NAV.map((item) => ({
		...item,
		pathname: route(getRootPathPublicPlaybooksCategory(item.slug))
	}));
}

function listingHubCategoriesForBuildingBlocks(): PublicOpportunitiesNavCategoryCatalogItem[] {
	return LISTING_HUB_CATEGORY_NAV.map((item) => ({
		...item,
		pathname: route(getRootPathPublicBuildingBlocksCategory(item.slug))
	}));
}

/** Backlink directory categories (aligned with `link_directory_categories` seed). */
const BACKLINK_CATEGORY_NAV: PublicOpportunitiesNavCategoryCatalogItem[] = [
	{
		label: 'Social platforms',
		slug: 'social-platforms',
		pathname: route(getRootPathPublicBuildBacklinksCategory('social-platforms'))
	},
	{
		label: 'Launch platforms',
		slug: 'launch-platforms',
		pathname: route(getRootPathPublicBuildBacklinksCategory('launch-platforms'))
	},
	{
		label: 'Maker and dev directories',
		slug: 'maker-dev-directory',
		pathname: route(getRootPathPublicBuildBacklinksCategory('maker-dev-directory'))
	},
	{
		label: 'AI tool directories',
		slug: 'ai-tool-directory',
		pathname: route(getRootPathPublicBuildBacklinksCategory('ai-tool-directory'))
	}
];

/** Source of truth for Opportunities mega-menu links (UI + JSON-LD). */
export const PUBLIC_OPPORTUNITIES_NAV_SECTIONS: readonly PublicOpportunitiesNavSectionCatalog[] = [
	{
		id: 'backlinks',
		label: 'Backlinks',
		blurb: 'Discover sites and link-building tactics for your stack.',
		groups: [
			{
				heading: 'Categories',
				items: BACKLINK_CATEGORY_NAV
			}
		],
		footerLinks: [
			{
				key: 'see-all',
				label: 'See All',
				pathname: route(getRootPathPublicBuildBacklinks()),
				description: 'Browse sites and tactics for earning backlinks.'
			},
			{
				key: 'categories',
				label: 'Categories',
				pathname: route(getRootPathPublicBuildBacklinksCategories()),
				description: 'Explore backlink opportunities by category.'
			},
			{
				key: 'tags',
				label: 'Tags',
				pathname: route(getRootPathPublicBuildBacklinksTags()),
				description: 'Filter sites by tag.'
			}
		]
	},
	{
		id: 'playbook',
		label: 'Playbooks',
		blurb: 'Browse playbooks, categories, or jump into the Skill Builder.',
		groups: [
			{
				heading: 'Categories',
				items: listingHubCategoriesForPlaybooks()
			}
		],
		footerLinks: [
			{
				key: 'see-all',
				label: 'See All',
				pathname: route(getRootPathPublicPlaybooks()),
				description: 'Browse every published playbook.'
			},
			{
				key: 'categories',
				label: 'Categories',
				pathname: route(getRootPathPublicPlaybooksCategories()),
				description: 'Explore playbooks by category.'
			},
			{
				key: 'tags',
				label: 'Tags',
				pathname: route(getRootPathPublicPlaybooksTags()),
				description: 'Filter playbooks by tag.'
			},
			{
				key: 'skill-builder',
				label: 'Skill Builder',
				pathname: route(getRootPathPublicSkillBuilder()),
				description: 'Build and export a SKILL.md from building blocks.'
			}
		]
	},
	{
		id: 'building-blocks',
		label: 'Building Blocks (Skills & MCPs)',
		blurb: 'Explore skills, MCP servers, and combo listings for your agents.',
		groups: [
			{
				heading: 'Categories',
				items: listingHubCategoriesForBuildingBlocks()
			},
			{
				heading: 'Browse by type',
				items: [
					{
						label: 'OpenQuok Core',
						slug: 'official',
						pathname: `${buildingBlocksHub}?type=official`,
						navIconKey: 'openquok-core'
					},
					{
						label: 'Skills',
						slug: 'skills',
						pathname: `${buildingBlocksHub}?type=skills`,
						navIconKey: 'skills'
					},
					{
						label: 'MCP',
						slug: 'mcp',
						pathname: `${buildingBlocksHub}?type=mcp`,
						navIconKey: 'mcp'
					},
					{
						label: 'Both',
						slug: 'both',
						pathname: `${buildingBlocksHub}?type=both`,
						navIconKey: 'both'
					}
				]
			}
		],
		footerLinks: [
			{
				key: 'see-all',
				label: 'See All',
				pathname: buildingBlocksHub,
				description: 'Browse every published building block.'
			},
			{
				key: 'categories',
				label: 'Categories',
				pathname: route(getRootPathPublicBuildingBlocksCategories()),
				description: 'Explore building blocks by category.'
			},
			{
				key: 'tags',
				label: 'Tags',
				pathname: route(getRootPathPublicBuildingBlocksTags()),
				description: 'Filter building blocks by tag.'
			}
		]
	}
];

/** Flat link list for JSON-LD and other consumers. */
export function listPublicOpportunitiesNavLinksForSection(
	section: PublicOpportunitiesNavSectionCatalog
): { name: string; pathname: string; description?: string }[] {
	const categoryLinks = section.groups.flatMap((group) =>
		group.items.map((item) => ({
			name: item.label,
			pathname: item.pathname
		}))
	);
	const footerLinks = section.footerLinks.map((link) => ({
		name: link.label,
		pathname: link.pathname,
		description: link.description
	}));
	return [...categoryLinks, ...footerLinks];
}