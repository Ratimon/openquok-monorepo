import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';

/** Networks served by `GET /api/v1/launch-showcase/embed` (Meta oEmbed today). */
export type LaunchShowcaseEmbedProvider = 'meta';

const META_OEMBED_PLATFORMS = new Set<LaunchShowcasePlatformFilter>([
	'facebook',
	'instagram',
	'threads'
]);

export function resolveLaunchShowcaseEmbedPlatform(
	platform: LaunchShowcasePlatformFilter
): LaunchShowcaseEmbedProvider | null {
	return META_OEMBED_PLATFORMS.has(platform) ? 'meta' : null;
}