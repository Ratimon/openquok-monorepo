import type { PublicOpportunitiesNavTab } from '$lib/config/constants/config';
import {
	getRootPathPublicBuildBacklinks,
	getRootPathPublicBuildBacklinksCategories,
	getRootPathPublicBuildBacklinksTags
} from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import {
	getRootPathPublicBuildingBlocks,
	getRootPathPublicBuildingBlocksCategories,
	getRootPathPublicBuildingBlocksTags
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import {
	getRootPathPublicPlaybooks,
	getRootPathPublicPlaybooksCategories,
	getRootPathPublicPlaybooksTags
} from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { getRootPathPublicSkillBuilder } from '$lib/area-public/constants/getRootPathPublicTools';
import { buildPublicOpportunitiesNavGroupsForTab } from '$lib/content/constants/buildPublicOpportunitiesNavListingGroups';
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

export type PublicOpportunitiesNavListingItem = {
	slug: string;
	label: string;
	pathname: string;
	sortOrder?: number;
	logoSrc?: string;
	iconName?: string;
};

export type PublicOpportunitiesNavGroupCatalog = {
	heading: string;
	headingPathname: string;
	items: readonly PublicOpportunitiesNavListingItem[];
	/** Show “See more” even when at or under the per-group listing cap. */
	seeMoreAlways?: boolean;
};

export type PublicOpportunitiesNavSectionCatalog = {
	id: PublicOpportunitiesNavTab;
	label: string;
	blurb: string;
	groups: readonly PublicOpportunitiesNavGroupCatalog[];
	footerLinks: readonly PublicOpportunitiesNavLinkCatalogItem[];
};

/** Max listings per category row in the header mega-menu before a “See more” link. */
export const PUBLIC_OPPORTUNITIES_NAV_MAX_LISTINGS_PER_GROUP = 8;

const buildingBlocksHub = route(getRootPathPublicBuildingBlocks());

/** Source of truth for Opportunities mega-menu links (UI + JSON-LD). */
export const PUBLIC_OPPORTUNITIES_NAV_SECTIONS: readonly PublicOpportunitiesNavSectionCatalog[] = [
	{
		id: 'backlinks',
		label: 'Backlinks',
		blurb: 'Discover sites and link-building tactics for your stack.',
		groups: buildPublicOpportunitiesNavGroupsForTab('backlinks'),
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
		groups: buildPublicOpportunitiesNavGroupsForTab('playbook'),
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
		groups: buildPublicOpportunitiesNavGroupsForTab('building-blocks'),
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
	const groupLinks = section.groups.flatMap((group) => [
		{ name: group.heading, pathname: group.headingPathname },
		...group.items.map((item) => ({
			name: item.label,
			pathname: item.pathname
		}))
	]);
	const footerLinks = section.footerLinks.map((link) => ({
		name: link.label,
		pathname: link.pathname,
		description: link.description
	}));
	return [...groupLinks, ...footerLinks];
}