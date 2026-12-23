import type {
	LaunchShowcaseProductSocialLinkViewModel,
	LaunchShowcasePublicConnectedChannelViewModel
} from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';

export type { LaunchShowcasePublicConnectedChannelViewModel };

const SOCIAL_LINK_KEY_TO_PLATFORM: Record<string, LaunchShowcasePlatformFilter> = {
	social_x: 'x',
	social_instagram: 'instagram',
	social_facebook: 'facebook',
	social_youtube: 'youtube',
	social_tiktok: 'tiktok'
};

export type LaunchProductPublicSocialSurfaceViewModel = {
	verifiedChannels: LaunchShowcasePublicConnectedChannelViewModel[];
	moreLinks: LaunchShowcaseProductSocialLinkViewModel[];
};

/** Merges OAuth-connected chart channels with profile social URLs, deduping by showcase platform. */
export function resolveLaunchProductPublicSocialSurface(input: {
	connectedChannels: LaunchShowcasePublicConnectedChannelViewModel[];
	socialLinks: LaunchShowcaseProductSocialLinkViewModel[];
}): LaunchProductPublicSocialSurfaceViewModel {
	const verifiedChannels = Array.isArray(input.connectedChannels) ? input.connectedChannels : [];
	const socialLinks = Array.isArray(input.socialLinks) ? input.socialLinks : [];

	const platformsWithVerified = new Set<LaunchShowcasePlatformFilter>();
	for (const channel of verifiedChannels) {
		if (channel.platform) platformsWithVerified.add(channel.platform);
	}

	const moreLinks = socialLinks.filter((link) => {
		const platform = SOCIAL_LINK_KEY_TO_PLATFORM[link.key];
		if (!platform) return true;
		return !platformsWithVerified.has(platform);
	});

	return { verifiedChannels, moreLinks };
}