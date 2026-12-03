import { getRootPathPublicAgents } from '$lib/area-public/constants/getRootPathPublicAgents';
import { getRootPathPublicChannels } from '$lib/area-public/constants/getRootPathPublicChannels';
import type { PublicLandingHeroStatBadge } from '$lib/content/constants/marketing/publicLandingHeroStatBadges';
import { publicFaqHref } from '$lib/content/utils/publicFaqLinks';
import { route } from '$lib/utils/path';

export const PUBLIC_ABOUT_PAGE_INTRO =
	'OpenQuok is a social media scheduler and directory launch workspace. You connect channels, queue posts on a visual calendar, and spread directory submits from one profile. AI agents reach OpenQuok through the CLI, MCP, and public API. You approve every draft before anything publishes.';

export const PUBLIC_ABOUT_PAGE_META_DESCRIPTION =
	'Meet OpenQuok: schedule social posts, launch on directories, and wire agent hosts and MCP clients through CLI and API — with human approval on every publish.';

export function getAboutPageMetaDescription(): string {
	return PUBLIC_ABOUT_PAGE_META_DESCRIPTION;
}

export type BuildAboutPageStatBadgesParams = {
	readonly channelCount: number;
	readonly agentIntegrationCount: number;
};

const PUBLIC_ABOUT_PAGE_TRIAL_STAT_VALUE = '7 days';

/** Three linked hero stat cards for `/about` — counts come from catalog registries. */
export function buildAboutPageStatBadges(
	params: BuildAboutPageStatBadgesParams
): readonly PublicLandingHeroStatBadge[] {
	const { channelCount, agentIntegrationCount } = params;

	return [
		{
			id: 'channels-catalog',
			value: String(channelCount),
			label: 'Channels in catalog',
			href: route(getRootPathPublicChannels())
		},
		{
			id: 'agent-integrations',
			value: String(agentIntegrationCount),
			label: 'Agent and MCP integrations',
			href: route(getRootPathPublicAgents())
		},
		{
			id: 'free-trial',
			value: PUBLIC_ABOUT_PAGE_TRIAL_STAT_VALUE,
			label: 'Free trial',
			href: publicFaqHref.pricing
		}
	];
}