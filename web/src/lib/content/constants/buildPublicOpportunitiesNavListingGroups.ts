import type { PublicOpportunitiesNavTab } from '$lib/config/constants/config';
import {
	getRootPathPublicBuildBacklinks,
	getRootPathPublicBuildBacklinksCategory
} from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import {
	getRootPathPublicBuildingBlocks,
	getRootPathPublicBuildingBlocksCategory
} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import {
	getRootPathPublicPlaybooks,
	getRootPathPublicPlaybooksCategory
} from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import {
	getRootPathPublicCreatorBuildingBlock,
	getRootPathPublicCreatorPlaybook
} from '$lib/area-public/constants/getRootPathPublicCreators';
import { listPublicChannelsForHub } from '$lib/content/constants/channels';
import { BUNDLED_DIRECTORY_LOGO_SLUGS } from '$lib/auto-launch/buildDirectoryAddChannelTiles';
import type {
	PublicOpportunitiesNavGroupCatalog,
	PublicOpportunitiesNavListingItem
} from '$lib/content/constants/publicOpportunitiesNavCatalog';
import { route } from '$lib/utils/path';

type DirectoryCatalogShard = {
	site: {
		slug: string;
		title: string;
		category_slug: string;
		sort_order?: number;
		logo_url?: string | null;
		openquok_channel_slug?: string | null;
		is_admin_published?: boolean;
	};
};

export type CatalogBuildingBlockListing = {
	slug: string;
	title: string;
	category_slug: string;
	owner_username: string;
	listing_kind: 'extension' | 'stack';
	sort_order?: number;
	is_admin_published?: boolean;
	is_official?: boolean;
	extension_type?: 'skills' | 'mcp' | 'both' | null;
	icon_url?: string | null;
	logo_image_url?: string | null;
	excerpt?: string | null;
	description?: string | null;
};

type ListingCatalogShard = {
	listing: CatalogBuildingBlockListing;
};

const directoryShards = import.meta.glob(
	'../../../../../backend/scripts/catalog/directory/*.json',
	{ eager: true, import: 'default' }
) as Record<string, DirectoryCatalogShard>;

const buildingBlockShards = import.meta.glob(
	'../../../../../backend/scripts/catalog/building-blocks/*.json',
	{ eager: true, import: 'default' }
) as Record<string, ListingCatalogShard>;

const playbookShards = import.meta.glob(
	'../../../../../backend/scripts/catalog/playbooks/*.json',
	{ eager: true, import: 'default' }
) as Record<string, ListingCatalogShard>;

const channelIconBySlug = new Map(
	listPublicChannelsForHub().map((channel) => [channel.slug, channel.icon] as const)
);

const BACKLINK_CATEGORY_META: { slug: string; label: string }[] = [
	{ slug: 'social-platforms', label: 'Social platforms' },
	{ slug: 'launch-platforms', label: 'Launch platforms' },
	{ slug: 'maker-dev-directory', label: 'Maker and dev directories' },
	{ slug: 'ai-tool-directory', label: 'AI tool directories' }
];

const LISTING_CATEGORY_META: { slug: string; label: string }[] = [
	{ slug: 'creative-media', label: 'Creative & media' },
	{ slug: 'analytics-metrics', label: 'Analytics & metrics' },
	{ slug: 'research-trends', label: 'Research & trends' },
	{ slug: 'developer-releases', label: 'Developer & releases' },
	{ slug: 'productivity-ops', label: 'Productivity & ops' },
	{ slug: 'social-publishing', label: 'Social publishing' },
	{ slug: 'social-growth', label: 'Social growth' }
];

const BUILDING_BLOCK_NAV_TYPE_META: {
	slug: 'skills' | 'mcp';
	label: string;
	pathname: string;
	matches: (listing: ListingCatalogShard['listing']) => boolean;
}[] = [
	{
		slug: 'skills',
		label: 'Skills',
		pathname: `${route(getRootPathPublicBuildingBlocks())}?type=skills`,
		matches: (listing) => listing.extension_type === 'skills'
	},
	{
		slug: 'mcp',
		label: 'MCP',
		pathname: `${route(getRootPathPublicBuildingBlocks())}?type=mcp`,
		matches: (listing) => listing.extension_type === 'mcp'
	}
];

function publishedDirectorySites(): DirectoryCatalogShard['site'][] {
	return Object.values(directoryShards)
		.map((shard) => shard.site)
		.filter((site) => site.is_admin_published !== false);
}

function publishedListings(kind: 'extension' | 'stack'): ListingCatalogShard['listing'][] {
	const shards = kind === 'extension' ? buildingBlockShards : playbookShards;
	return Object.values(shards)
		.map((shard) => shard.listing)
		.filter(
			(listing) =>
				listing.is_admin_published !== false && listing.listing_kind === kind
		);
}

function sortNavListings(items: PublicOpportunitiesNavListingItem[]): PublicOpportunitiesNavListingItem[] {
	return [...items].sort(
		(a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.label.localeCompare(b.label)
	);
}

function directorySiteLogo(site: DirectoryCatalogShard['site']): {
	logoSrc?: string;
	iconName?: string;
} {
	const channelSlug = site.openquok_channel_slug ?? site.slug;
	const channelIcon = channelIconBySlug.get(channelSlug);
	if (channelIcon) return { iconName: channelIcon };

	if (BUNDLED_DIRECTORY_LOGO_SLUGS.has(site.slug)) {
		return { logoSrc: `/icons/link-directory/${site.slug}.svg` };
	}

	if (site.logo_url) {
		try {
			const url = new URL(site.logo_url);
			if (url.pathname.startsWith('/icons/link-directory/')) {
				return { logoSrc: url.pathname };
			}
			if (url.hostname === 'www.openquok.com' || url.hostname === 'openquok.com') {
				return { logoSrc: `${url.pathname}${url.search}` };
			}
		} catch {
			// fall through
		}
		return { logoSrc: site.logo_url };
	}

	return {};
}

function toDirectoryNavItem(site: DirectoryCatalogShard['site']): PublicOpportunitiesNavListingItem {
	const branding = directorySiteLogo(site);
	return {
		slug: site.slug,
		label: site.title,
		pathname: route(`${getRootPathPublicBuildBacklinks()}/${encodeURIComponent(site.slug)}`),
		sortOrder: site.sort_order,
		...branding
	};
}

function toListingNavItem(
	listing: ListingCatalogShard['listing']
): PublicOpportunitiesNavListingItem {
	const pathname =
		listing.listing_kind === 'extension'
			? route(
					getRootPathPublicCreatorBuildingBlock(listing.owner_username, listing.slug)
				)
			: route(getRootPathPublicCreatorPlaybook(listing.owner_username, listing.slug));

	const logoSrc = listing.logo_image_url ?? listing.icon_url ?? undefined;

	return {
		slug: listing.slug,
		label: listing.title,
		pathname,
		sortOrder: listing.sort_order,
		logoSrc: logoSrc ?? undefined
	};
}

function buildCategoryGroups(params: {
	categories: { slug: string; label: string }[];
	categoryPath: (slug: string) => string;
	itemsByCategory: Map<string, PublicOpportunitiesNavListingItem[]>;
}): PublicOpportunitiesNavGroupCatalog[] {
	const groups: PublicOpportunitiesNavGroupCatalog[] = [];
	for (const category of params.categories) {
		const items = params.itemsByCategory.get(category.slug) ?? [];
		if (items.length === 0) continue;
		groups.push({
			heading: category.label,
			headingPathname: route(params.categoryPath(category.slug)),
			items: sortNavListings(items)
		});
	}
	return groups;
}

function buildBacklinkGroups(): PublicOpportunitiesNavGroupCatalog[] {
	const sites = publishedDirectorySites();
	const itemsByCategory = new Map<string, PublicOpportunitiesNavListingItem[]>();
	for (const site of sites) {
		const item = toDirectoryNavItem(site);
		const bucket = itemsByCategory.get(site.category_slug) ?? [];
		bucket.push(item);
		itemsByCategory.set(site.category_slug, bucket);
	}
	return buildCategoryGroups({
		categories: BACKLINK_CATEGORY_META,
		categoryPath: getRootPathPublicBuildBacklinksCategory,
		itemsByCategory
	});
}

function buildPlaybookGroups(): PublicOpportunitiesNavGroupCatalog[] {
	const listings = publishedListings('stack');
	const itemsByCategory = new Map<string, PublicOpportunitiesNavListingItem[]>();
	for (const listing of listings) {
		const item = toListingNavItem(listing);
		const bucket = itemsByCategory.get(listing.category_slug) ?? [];
		bucket.push(item);
		itemsByCategory.set(listing.category_slug, bucket);
	}
	return buildCategoryGroups({
		categories: LISTING_CATEGORY_META,
		categoryPath: getRootPathPublicPlaybooksCategory,
		itemsByCategory
	}).map((group) => ({ ...group, seeMoreAlways: true }));
}

function buildBuildingBlockGroups(): PublicOpportunitiesNavGroupCatalog[] {
	const listings = publishedListings('extension');

	const groups: PublicOpportunitiesNavGroupCatalog[] = [];
	for (const type of BUILDING_BLOCK_NAV_TYPE_META) {
		const matching = listings.filter(type.matches).map((listing) => toListingNavItem(listing));
		if (matching.length === 0) continue;
		groups.push({
			heading: type.label,
			headingPathname: type.pathname,
			items: sortNavListings(matching),
			seeMoreAlways: true
		});
	}
	return groups;
}

const GROUPS_BY_TAB: Record<PublicOpportunitiesNavTab, PublicOpportunitiesNavGroupCatalog[]> = {
	backlinks: buildBacklinkGroups(),
	playbook: buildPlaybookGroups(),
	'building-blocks': buildBuildingBlockGroups()
};

export function buildPublicOpportunitiesNavGroupsForTab(
	tab: PublicOpportunitiesNavTab
): PublicOpportunitiesNavGroupCatalog[] {
	return GROUPS_BY_TAB[tab];
}

export function getPublishedBuildingBlockListingBySlug(
	slug: string
): CatalogBuildingBlockListing | undefined {
	for (const shard of Object.values(buildingBlockShards)) {
		const listing = shard.listing;
		if (
			listing.slug === slug &&
			listing.is_admin_published !== false &&
			listing.listing_kind === 'extension'
		) {
			return listing;
		}
	}
	return undefined;
}

export function buildingBlockListingCreatorPathname(listing: CatalogBuildingBlockListing): string {
	return route(getRootPathPublicCreatorBuildingBlock(listing.owner_username, listing.slug));
}