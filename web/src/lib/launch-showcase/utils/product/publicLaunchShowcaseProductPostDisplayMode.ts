import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';
import { LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS } from '$lib/launch-showcase/constants/launchShowcasePublicProductEmbedPlatforms';

export type LaunchShowcaseProductPostDisplayMode = 'embed' | 'apiFallback';

export function publicLaunchShowcaseProductPostDisplayMode(
	platform: LaunchShowcasePlatformFilter,
	options?: { preferApiFallback?: boolean }
): LaunchShowcaseProductPostDisplayMode {
	if (options?.preferApiFallback) return 'apiFallback';
	if (LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS.includes(platform)) return 'embed';
	return 'apiFallback';
}