import { icons, type IconName } from '$data/icons';

import { getRootPathPublicCreatorBuildingBlock } from '$lib/area-public/constants/getRootPathPublicCreators';
import type { FeaturesAnimatedModel } from '$lib/content/constants/agents/types';
import { route } from '$lib/utils/path';

type CatalogBuildingBlockListing = {
	slug: string;
	title: string;
	owner_username: string;
	listing_kind: 'extension' | 'stack';
	is_admin_published?: boolean;
	is_official?: boolean;
	extension_type?: 'skills' | 'mcp' | 'both' | null;
	excerpt?: string | null;
	description?: string | null;
};

type ListingCatalogShard = {
	listing: CatalogBuildingBlockListing;
};

const buildingBlockShards = import.meta.glob(
	'../../../../../../backend/scripts/catalog/building-blocks/*.json',
	{ eager: true, import: 'default' }
) as Record<string, ListingCatalogShard>;

type CarouselListingSpec = {
	slug: string;
	description?: string;
	provider?: string;
};

const SOCIAL_AGENT_INTEGRATION_SPECS: readonly CarouselListingSpec[] = [
	{ slug: 'openquok-documentary-animation-documentary-studio' },
	{ slug: 'openquok-explainer-map-channel-studio' },
	{ slug: 'capcut-edit' }
];

const DIRECTORY_AGENT_INTEGRATION_SPECS: readonly CarouselListingSpec[] = [
	{
		slug: 'bloom-mcp',
		description:
			'Register Bloom MCP to onboard your brand and generate on-brand images — then reuse logos and creatives on My Products profiles and directory launches with OpenQuok.'
	},
	{
		slug: 'revenuecat-mcp',
		description:
			'Connect RevenueCat MCP to read MRR, trials, and churn — then sharpen your product profile and directory pitch in OpenQuok before you submit on each site.'
	},
	{
		slug: 'openquok-core',
		description:
			'Install openquok-core and openquok-directory-launch from Building Blocks — list profiles, ensure variants, check listing readiness, then use the browser extension when you submit on the directory site.'
	}
];

function getPublishedBuildingBlockListingBySlug(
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

function buildingBlockListingCreatorPathname(listing: CatalogBuildingBlockListing): string {
	return route(getRootPathPublicCreatorBuildingBlock(listing.owner_username, listing.slug));
}

function truncateDescription(text: string, maxLen = 180): string {
	const trimmed = text.trim();
	if (trimmed.length <= maxLen) return trimmed;
	const slice = trimmed.slice(0, maxLen);
	const lastSpace = slice.lastIndexOf(' ');
	return (lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trimEnd() + '…';
}

function providerLabelForListing(listing: CatalogBuildingBlockListing): string {
	if (listing.extension_type === 'mcp') return 'Building block · MCP';
	if (listing.extension_type === 'both') return 'Building block · Skills & MCP';
	if (listing.is_official) return 'Official skill';
	return 'Building block · Skills';
}

function iconForListing(listing: CatalogBuildingBlockListing): {
	iconName: IconName;
	containerClass: string;
	iconClass: string;
} {
	if (listing.is_official) {
		return {
			iconName: icons.OpenQuok.name,
			containerClass: 'bg-primary/10',
			iconClass: 'size-12'
		};
	}
	if (listing.slug === 'bloom-mcp') {
		return { iconName: icons.Bloom.name, containerClass: 'bg-white', iconClass: 'size-14' };
	}
	if (listing.slug === 'revenuecat-mcp') {
		return { iconName: icons.RevenueCat.name, containerClass: 'bg-white', iconClass: 'size-14' };
	}
	return {
		iconName: icons.Terminal.name,
		containerClass: 'bg-base-200',
		iconClass: 'size-12 text-base-content'
	};
}

function listingToCarouselModel(spec: CarouselListingSpec): FeaturesAnimatedModel | null {
	const listing = getPublishedBuildingBlockListingBySlug(spec.slug);
	if (!listing) return null;

	const branding = iconForListing(listing);
	const descriptionSource =
		spec.description ??
		listing.excerpt ??
		listing.description ??
		`Browse ${listing.title} in Building Blocks.`;

	return {
		name: listing.title,
		provider: spec.provider ?? providerLabelForListing(listing),
		description: truncateDescription(descriptionSource),
		href: buildingBlockListingCreatorPathname(listing),
		iconName: branding.iconName,
		containerClass: branding.containerClass,
		iconClass: branding.iconClass
	};
}

function buildCarouselModels(specs: readonly CarouselListingSpec[]): FeaturesAnimatedModel[] {
	return specs.map(listingToCarouselModel).filter((model): model is FeaturesAnimatedModel => model !== null);
}

export const DEFAULT_AGENT_INTEGRATIONS = buildCarouselModels(SOCIAL_AGENT_INTEGRATION_SPECS);

export const DEFAULT_DIRECTORY_AGENT_INTEGRATIONS = buildCarouselModels(
	DIRECTORY_AGENT_INTEGRATION_SPECS
);