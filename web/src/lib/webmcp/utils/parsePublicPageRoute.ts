import { getRootPathPublicAgents } from '$lib/area-public/constants/getRootPathPublicAgents';
import { getRootPathPublicBuildBacklinks } from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { getRootPathPublicChannels } from '$lib/area-public/constants/getRootPathPublicChannels';
import { getRootPathPublicPlaybooks } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import { route } from '$lib/utils/path';

export type PublicCatalogHubKind = 'playbooks' | 'building_blocks' | 'build_backlinks' | 'pricing';

export type PublicPageRouteContext =
	| { kind: 'other'; pathname: string }
	| { kind: 'channel_landing'; pathname: string; channelSlug: string }
	| { kind: 'agent_landing'; pathname: string; agentSlug: string }
	| { kind: 'agent_channel_landing'; pathname: string; agentSlug: string; channelSlug: string }
	| {
			kind: 'catalog_hub';
			pathname: string;
			hub: PublicCatalogHubKind;
			categorySlug?: string;
			tagSlug?: string;
			listingSlug?: string;
	  };

function decodeSegment(segment: string): string {
	try {
		return decodeURIComponent(segment.trim()).toLowerCase();
	} catch {
		return segment.trim().toLowerCase();
	}
}

function matchCatalogHub(
	pathname: string,
	hubSegment: string,
	hub: PublicCatalogHubKind
): PublicPageRouteContext | null {
	const base = route(hubSegment);
	if (pathname === base) {
		return { kind: 'catalog_hub', pathname, hub };
	}
	if (!pathname.startsWith(`${base}/`)) return null;

	const rest = pathname.slice(base.length + 1);
	const parts = rest.split('/').filter(Boolean);
	if (parts.length === 0) {
		return { kind: 'catalog_hub', pathname, hub };
	}

	if (parts[0] === 'categories' && parts[1]) {
		const categorySlug = decodeSegment(parts[1]);
		if (parts[2] === 'tags' && parts[3]) {
			return {
				kind: 'catalog_hub',
				pathname,
				hub,
				categorySlug,
				tagSlug: decodeSegment(parts[3])
			};
		}
		return { kind: 'catalog_hub', pathname, hub, categorySlug };
	}

	if (parts[0] === 'tags' && parts[1]) {
		return { kind: 'catalog_hub', pathname, hub, tagSlug: decodeSegment(parts[1]) };
	}

	if (parts.length === 1) {
		return {
			kind: 'catalog_hub',
			pathname,
			hub,
			listingSlug: decodeSegment(parts[0]!)
		};
	}

	return { kind: 'catalog_hub', pathname, hub };
}

export function parsePublicPageRoute(pathname: string): PublicPageRouteContext {
	const normalized = route(pathname);

	const playbooks = matchCatalogHub(normalized, getRootPathPublicPlaybooks(), 'playbooks');
	if (playbooks) return playbooks;

	const buildingBlocks = matchCatalogHub(
		normalized,
		getRootPathPublicBuildingBlocks(),
		'building_blocks'
	);
	if (buildingBlocks) return buildingBlocks;

	const buildBacklinks = matchCatalogHub(
		normalized,
		getRootPathPublicBuildBacklinks(),
		'build_backlinks'
	);
	if (buildBacklinks) return buildBacklinks;

	if (normalized === '/pricing' || normalized.startsWith('/pricing/')) {
		return { kind: 'catalog_hub', pathname: normalized, hub: 'pricing' };
	}

	const channelsBase = route(getRootPathPublicChannels());
	if (normalized.startsWith(`${channelsBase}/`)) {
		const slug = decodeSegment(normalized.slice(channelsBase.length + 1).split('/')[0] ?? '');
		if (slug) return { kind: 'channel_landing', pathname: normalized, channelSlug: slug };
	}

	const agentsBase = route(getRootPathPublicAgents());
	if (normalized.startsWith(`${agentsBase}/`)) {
		const rest = normalized.slice(agentsBase.length + 1);
		const parts = rest.split('/').filter(Boolean);
		const agentSlug = parts[0] ? decodeSegment(parts[0]) : '';
		if (!agentSlug) return { kind: 'other', pathname: normalized };
		const channelSlug = parts[1] ? decodeSegment(parts[1]) : '';
		if (channelSlug) {
			return {
				kind: 'agent_channel_landing',
				pathname: normalized,
				agentSlug,
				channelSlug
			};
		}
		return { kind: 'agent_landing', pathname: normalized, agentSlug };
	}

	return { kind: 'other', pathname: normalized };
}