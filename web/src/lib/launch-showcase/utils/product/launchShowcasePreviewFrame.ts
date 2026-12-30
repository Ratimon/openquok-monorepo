import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';
import {
	aspectRatioIsPortrait,
	intrinsicSizeAtWidth,
	LAUNCH_SHOWCASE_IMPORTED_THUMB_IMAGE_CLASS,
	normalizeLaunchShowcasePlatform,
	resolveShowcaseAspectPreset,
	type ShowcasePreviewHints,
	tailwindAspectClassForPreset
} from '$lib/social/platformMediaLayout';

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