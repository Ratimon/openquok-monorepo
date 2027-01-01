import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';
import { LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS } from '$lib/launch-showcase/constants/launchShowcasePublicProductEmbedPlatforms';
import {
	aspectRatioIsPortrait,
	intrinsicSizeAtWidth,
	LAUNCH_SHOWCASE_IMPORTED_THUMB_IMAGE_CLASS,
	normalizeLaunchShowcasePlatform,
	resolveShowcaseAspectPreset,
	type ShowcasePreviewHints,
	tailwindAspectClassForPreset
} from '$lib/social/platformMediaLayout';

/** Whether the product page may show a persisted showcase preview (R2) for this post. */
export function launchShowcaseProductPostHasStoredPreview(post: {
	mediaKind: string;
	previewImageUrl: string | null | undefined;
}): boolean {
	const url = post.previewImageUrl?.trim();
	if (!url) return false;
	return post.mediaKind === 'image' || post.mediaKind === 'video';
}

export type LaunchShowcaseProductPostDisplayMode = 'embed' | 'apiFallback';

export function publicLaunchShowcaseProductPostDisplayMode(
	platform: LaunchShowcasePlatformFilter,
	options?: { preferApiFallback?: boolean }
): LaunchShowcaseProductPostDisplayMode {
	if (options?.preferApiFallback) return 'apiFallback';
	if (LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS.includes(platform)) return 'embed';
	return 'apiFallback';
}

export type LaunchShowcasePreviewFrame = {
	containerClass: string;
	imageClass: string;
	width: number;
	height: number;
};

const FRAME_CHROME =
	'relative mt-2 overflow-hidden rounded-lg border border-base-300/70 bg-base-200';

/**
 * Preview frames follow each network’s typical media shape (`platformMediaLayout` preset map).
 * `object-contain` keeps imported thumbnails fully visible.
 */
export function resolveLaunchShowcasePreviewFrame(
	platform: LaunchShowcasePlatformFilter | string | null | undefined,
	hints?: ShowcasePreviewHints
): LaunchShowcasePreviewFrame {
	const normalized = normalizeLaunchShowcasePlatform(platform);
	const preset = resolveShowcaseAspectPreset(platform, hints);
	const contain = LAUNCH_SHOWCASE_IMPORTED_THUMB_IMAGE_CLASS;

	if (normalized === 'tiktok') {
		const size = intrinsicSizeAtWidth(preset, 270);
		return {
			containerClass: `${FRAME_CHROME} mx-auto flex w-full max-w-[13.5rem] justify-center`,
			imageClass: `h-auto max-h-[24rem] w-full ${contain}`,
			...size
		};
	}

	if (normalized === 'instagram') {
		const size = intrinsicSizeAtWidth(preset, 320);
		return {
			containerClass: `${FRAME_CHROME} mx-auto flex w-full max-w-[16rem] justify-center`,
			imageClass: `h-auto max-h-[22rem] w-full ${contain}`,
			...size
		};
	}

	const size = intrinsicSizeAtWidth(preset, 640);
	const aspectClass = tailwindAspectClassForPreset(preset);
	return {
		containerClass: `${FRAME_CHROME} ${aspectClass} w-full`,
		imageClass: `h-full w-full ${contain}`,
		...size
	};
}

/** Loading placeholder shell aligned with {@link resolveLaunchShowcasePreviewFrame}. */
export function resolveLaunchShowcasePreviewLoadingContainerClass(
	platform: LaunchShowcasePlatformFilter | string | null | undefined,
	hints?: ShowcasePreviewHints
): string {
	const normalized = normalizeLaunchShowcasePlatform(platform);
	if (normalized === 'tiktok') {
		return 'mx-auto min-h-48 max-w-[13.5rem]';
	}
	if (normalized === 'instagram') {
		return 'mx-auto min-h-52 max-w-[16rem]';
	}
	const preset = resolveShowcaseAspectPreset(platform, hints);
	if (aspectRatioIsPortrait(preset)) {
		return 'mx-auto min-h-48 max-w-[13.5rem]';
	}
	return 'max-h-40 min-h-24';
}