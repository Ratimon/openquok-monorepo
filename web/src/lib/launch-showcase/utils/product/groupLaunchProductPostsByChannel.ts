import type { LaunchShowcasePublicConnectedChannelViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import type {
	LaunchShowcasePlatformFilter,
	LaunchShowcaseProductPageViewModel,
	LaunchShowcaseProductPostViewModel
} from '$lib/launch-showcase/launch-showcase.types';
import { showcasePlatformLabel } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

export type LaunchProductChannelPostItem = {
	post: LaunchShowcaseProductPostViewModel;
	postGroupId: string;
	publishedAt: string;
	onChart: boolean;
	/** Renders community notes thread under this post (one anchor per post group). */
	isNotesAnchor: boolean;
	notesAnchorPostId: string;
};

export type LaunchProductChannelPostsSection = {
	platform: LaunchShowcasePlatformFilter;
	channelLabel: string;
	channelIdentifier: string;
	pictureUrl: string | null;
	items: LaunchProductChannelPostItem[];
};

function channelForPlatform(
	platform: LaunchShowcasePlatformFilter,
	connectedChannels: LaunchShowcasePublicConnectedChannelViewModel[]
): LaunchShowcasePublicConnectedChannelViewModel | null {
	for (const channel of connectedChannels) {
		if (channel.platform === platform) return channel;
	}
	for (const channel of connectedChannels) {
		const id = channel.identifier?.trim().toLowerCase();
		if (id === platform || id === 'twitter' && platform === 'x') return channel;
	}
	return null;
}

function sectionSortKey(platform: LaunchShowcasePlatformFilter, order: Map<string, number>): number {
	const base = order.get(platform);
	return base !== undefined ? base : 1000 + platform.charCodeAt(0);
}

/** Flatten post groups into per-platform sections aligned with verified channels. */
export function groupLaunchProductPostsByChannel(input: {
	postGroups: LaunchShowcaseProductPageViewModel['postGroups'];
	connectedChannels: LaunchShowcasePublicConnectedChannelViewModel[];
}): LaunchProductChannelPostsSection[] {
	const groups = Array.isArray(input.postGroups) ? input.postGroups : [];
	const connectedChannels = Array.isArray(input.connectedChannels) ? input.connectedChannels : [];

	const platformOrder = new Map<string, number>();
	connectedChannels.forEach((ch, index) => {
		if (ch.platform && !platformOrder.has(ch.platform)) {
			platformOrder.set(ch.platform, index);
		}
	});

	const buckets = new Map<LaunchShowcasePlatformFilter, LaunchProductChannelPostItem[]>();

	for (const group of groups) {
		const posts = group.posts ?? [];
		if (posts.length === 0) continue;
		const anchorPostId = posts[0]!.id;
		for (const post of posts) {
			const platform = post.platform;
			const list = buckets.get(platform) ?? [];
			list.push({
				post,
				postGroupId: group.id,
				publishedAt: group.publishedAt,
				onChart: group.onChart,
				isNotesAnchor: post.id === anchorPostId,
				notesAnchorPostId: anchorPostId
			});
			buckets.set(platform, list);
		}
	}

	const sections: LaunchProductChannelPostsSection[] = [];
	for (const [platform, items] of buckets) {
		items.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
		const matched = channelForPlatform(platform, connectedChannels);
		sections.push({
			platform,
			channelLabel: matched?.label?.trim() || showcasePlatformLabel(platform),
			channelIdentifier: matched?.identifier?.trim().toLowerCase() || platform,
			pictureUrl: matched?.pictureUrl?.trim() || null,
			items
		});
	}

	sections.sort(
		(a, b) => sectionSortKey(a.platform, platformOrder) - sectionSortKey(b.platform, platformOrder)
	);
	return sections;
}