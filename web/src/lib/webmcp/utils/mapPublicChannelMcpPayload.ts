import type { PublicChannelLandingPageViewModel } from '$lib/content/constants/channels';
import { MAX_AGENT_CHANNEL_AUDIENCE_CARDS } from '$lib/content/constants/agents/ecosystems';
import { getRootPathPublicChannel } from '$lib/area-public/constants/getRootPathPublicChannels';
import { route } from '$lib/utils/path';

export type PublicChannelMcpAudienceCard = {
	title: string;
	description: string;
};

export type PublicChannelMcpPayload = {
	slug: string;
	platformLabel: string;
	available: boolean;
	url: string;
	heroTitle: string;
	heroDescription: string;
	metaTitle: string;
	metaDescription: string;
	docsPath?: string;
	audienceCards: PublicChannelMcpAudienceCard[];
};

export function mapAudienceCardsForMcp(
	cards: readonly { title: string; description: string }[],
	max = MAX_AGENT_CHANNEL_AUDIENCE_CARDS
): PublicChannelMcpAudienceCard[] {
	return cards.slice(0, max).map((card) => ({
		title: card.title,
		description: card.description
	}));
}

export function mapPublicChannelForMcp(
	channel: PublicChannelLandingPageViewModel,
	siteUrl: string
): PublicChannelMcpPayload {
	const path = route(getRootPathPublicChannel(channel.slug));
	const url = `${siteUrl.replace(/\/+$/, '')}${path}`;
	return {
		slug: channel.slug,
		platformLabel: channel.platformLabel,
		available: channel.available,
		url,
		heroTitle: channel.heroTitle,
		heroDescription: channel.heroDescription,
		metaTitle: channel.metaTitle,
		metaDescription: channel.metaDescription,
		docsPath: channel.docsPath,
		audienceCards: mapAudienceCardsForMcp(channel.audienceCards)
	};
}