import type { LaunchShowcasePublicConnectedChannelViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';

export type PublicChartChannelPlatformGroup = {
	identifier: string;
	channels: LaunchShowcasePublicConnectedChannelViewModel[];
};

/** Group verified chart channels by provider identifier (same layout as account Channels rows). */
export function groupPublicChartChannelsByIdentifier(
	channels: LaunchShowcasePublicConnectedChannelViewModel[]
): PublicChartChannelPlatformGroup[] {
	const map = new Map<string, LaunchShowcasePublicConnectedChannelViewModel[]>();
	for (const channel of channels) {
		const key = channel.identifier?.trim().toLowerCase() || 'unknown';
		const list = map.get(key);
		if (list) list.push(channel);
		else map.set(key, [channel]);
	}
	return [...map.entries()].map(([identifier, groupChannels]) => ({
		identifier,
		channels: groupChannels
	}));
}