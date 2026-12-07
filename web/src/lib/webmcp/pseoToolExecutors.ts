import { getRootPathPublicChannel } from '$lib/area-public/constants/getRootPathPublicChannels';
import { publicAgentByPagePresenter } from '$lib/area-public/index';
import { getPublicAgentHostBySlug } from '$lib/content/constants/agents';
import {
	getPublicChannelBySlug,
	listPublicChannelsForHub,
	listPublicDirectoryChannelsForHub
} from '$lib/content/constants/channels';
import { getPublicMcpLandingBySlug } from '$lib/content/constants/mcps';
import { route } from '$lib/utils/path';

import {
	buildAgentIntegrationsIndex,
	listAgentIntegrationsForChannelFromIndex
} from '$lib/webmcp/data/buildAgentIntegrationsIndex';
import { mapAudienceCardsForMcp, mapPublicChannelForMcp } from '$lib/webmcp/utils/mapPublicChannelMcpPayload';
import {
	normalizePublicWebMcpNavigateTarget
} from '$lib/webmcp/utils/isPublicWebMcpNavigablePath';
import {
	parsePublicPageRoute,
	type PublicPageRouteContext
} from '$lib/webmcp/utils/parsePublicPageRoute';

export type PseoToolFailure = { ok: false; message: string };
export type PseoToolSuccess<T extends Record<string, unknown>> = { ok: true; data: T };
export type PseoToolResult<T extends Record<string, unknown>> =
	| PseoToolSuccess<T>
	| PseoToolFailure;

export type PseoToolExecutorDeps = {
	siteUrl: string;
	pathname: string;
	navigate: (path: string) => void | Promise<void>;
};

export function executeNavigateToPage(
	input: { path: string },
	deps: PseoToolExecutorDeps
): PseoToolResult<{ path: string; navigated: boolean }> {
	const target = normalizePublicWebMcpNavigateTarget(input.path);
	if (!target) {
		return {
			ok: false,
			message:
				'Path is not allowed. Use public marketing URLs (channels, agents, docs, playbooks, pricing, etc.). Auth and workspace routes are blocked.'
		};
	}
	void deps.navigate(target);
	return { ok: true, data: { path: target, navigated: true } };
}

export function executeListPublicChannels(
	deps: PseoToolExecutorDeps
): PseoToolResult<{
	count: number;
	channels: {
		slug: string;
		platformLabel: string;
		available: boolean;
		url: string;
		kind: 'social' | 'directory';
	}[];
}> {
	const origin = deps.siteUrl.replace(/\/+$/, '');
	const social = listPublicChannelsForHub().map((channel) => ({
		slug: channel.slug,
		platformLabel: channel.platformLabel,
		available: channel.available,
		url: `${origin}${route(getRootPathPublicChannel(channel.slug))}`,
		kind: 'social' as const
	}));
	const directory = listPublicDirectoryChannelsForHub().map((channel) => ({
		slug: channel.slug,
		platformLabel: channel.platformLabel,
		available: channel.available,
		url: `${origin}${route(getRootPathPublicChannel(channel.slug))}`,
		kind: 'directory' as const
	}));
	const channels = [...social, ...directory];
	return { ok: true, data: { count: channels.length, channels } };
}

export function executeGetPublicChannel(
	input: { slug: string },
	deps: PseoToolExecutorDeps
): PseoToolResult<{ channel: ReturnType<typeof mapPublicChannelForMcp> }> {
	const slug = input.slug.trim().toLowerCase();
	if (!slug) {
		return { ok: false, message: 'slug is required' };
	}
	const channel = getPublicChannelBySlug(slug);
	if (!channel) {
		return { ok: false, message: `No public channel landing for slug "${slug}"` };
	}
	return { ok: true, data: { channel: mapPublicChannelForMcp(channel, deps.siteUrl) } };
}

export function executeListAgentIntegrations(
	input: { channelSlug?: string },
	deps: PseoToolExecutorDeps
): PseoToolResult<{
	channelSlug: string | null;
	count: number;
	integrations: Record<string, unknown>[];
}> {
	const index = buildAgentIntegrationsIndex(deps.siteUrl);
	const channelSlug = input.channelSlug?.trim().toLowerCase() || null;

	if (channelSlug) {
		const integrations = listAgentIntegrationsForChannelFromIndex(index, channelSlug);
		return {
			ok: true,
			data: { channelSlug, count: integrations.length, integrations }
		};
	}

	const integrations = index.map(({ slug, title, kind, available, hubUrl, channelSlugs }) => ({
		slug,
		title,
		kind,
		available,
		hubUrl,
		channelCount: channelSlugs.length
	}));

	return {
		ok: true,
		data: { channelSlug: null, count: integrations.length, integrations }
	};
}

function catalogHubSuggestedTools(hub: PublicPageRouteContext & { kind: 'catalog_hub' }) {
	switch (hub.hub) {
		case 'playbooks':
			return {
				search_playbooks: {
					categorySlug: hub.categorySlug,
					tagSlugs: hub.tagSlug ? [hub.tagSlug] : undefined
				},
				get_listing:
					hub.listingSlug && !hub.categorySlug && !hub.tagSlug
						? { slug: hub.listingSlug, kind: 'playbook' as const }
						: undefined
			};
		case 'building_blocks':
			return {
				search_building_blocks: {
					categorySlug: hub.categorySlug,
					tagSlugs: hub.tagSlug ? [hub.tagSlug] : undefined
				},
				get_listing:
					hub.listingSlug && !hub.categorySlug && !hub.tagSlug
						? { slug: hub.listingSlug, kind: 'building_block' as const }
						: undefined
			};
		case 'build_backlinks':
			return {
				search_build_backlinks_sites: {
					categorySlug: hub.categorySlug,
					tagSlugs: hub.tagSlug ? [hub.tagSlug] : undefined
				},
				get_build_backlinks_site:
					hub.listingSlug && !hub.categorySlug && !hub.tagSlug
						? { slug: hub.listingSlug }
						: undefined
			};
		case 'pricing':
			return { get_pricing_summary: {} };
		default:
			return {};
	}
}

export function executeGetPublicPageContext(
	deps: PseoToolExecutorDeps
): PseoToolResult<Record<string, unknown>> {
	const routeContext = parsePublicPageRoute(deps.pathname);

	const base: Record<string, unknown> = {
		pathname: deps.pathname,
		routeKind: routeContext.kind
	};

	if (routeContext.kind === 'channel_landing') {
		const channel = getPublicChannelBySlug(routeContext.channelSlug);
		if (!channel) {
			return { ok: false, message: `Channel landing not found for "${routeContext.channelSlug}"` };
		}
		return {
			ok: true,
			data: {
				...base,
				channelSlug: routeContext.channelSlug,
				channel: mapPublicChannelForMcp(channel, deps.siteUrl),
				suggestedTools: {
					list_agent_integrations: { channelSlug: routeContext.channelSlug },
					get_public_channel: { slug: routeContext.channelSlug }
				}
			}
		};
	}

	if (routeContext.kind === 'agent_landing') {
		const landing =
			getPublicAgentHostBySlug(routeContext.agentSlug) ??
			getPublicMcpLandingBySlug(routeContext.agentSlug);
		if (!landing) {
			return { ok: false, message: `Agent landing not found for "${routeContext.agentSlug}"` };
		}
		return {
			ok: true,
			data: {
				...base,
				agentSlug: routeContext.agentSlug,
				pageType: landing.pageType,
				heroTitle: landing.heroTitle,
				heroDescription: landing.heroDescription,
				agentLabel: landing.agentLabel,
				available: landing.available,
				audienceCards: mapAudienceCardsForMcp(landing.audienceCards)
			}
		};
	}

	if (routeContext.kind === 'agent_channel_landing') {
		const vm = publicAgentByPagePresenter.loadAgentChannelStateless(
			routeContext.agentSlug,
			routeContext.channelSlug
		);
		if (!vm) {
			return {
				ok: false,
				message: `No agent × channel landing for "${routeContext.agentSlug}" on "${routeContext.channelSlug}"`
			};
		}
		const landing = vm.landingVm;
		return {
			ok: true,
			data: {
				...base,
				agentSlug: routeContext.agentSlug,
				channelSlug: routeContext.channelSlug,
				pageType: landing.pageType,
				heroTitle: landing.heroTitle,
				heroDescription: landing.heroDescription,
				agentLabel: landing.agentLabel,
				channelLabel: vm.channelLabel,
				cliExamplesPath: vm.cliExamplesPath,
				available: landing.available,
				audienceCards: mapAudienceCardsForMcp(landing.audienceCards)
			}
		};
	}

	if (routeContext.kind === 'catalog_hub') {
		return {
			ok: true,
			data: {
				...base,
				hub: routeContext.hub,
				categorySlug: routeContext.categorySlug,
				tagSlug: routeContext.tagSlug,
				listingSlug: routeContext.listingSlug,
				suggestedCatalogTools: catalogHubSuggestedTools(routeContext)
			}
		};
	}

	return { ok: true, data: base };
}