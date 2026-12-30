import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';

export type LaunchShowcasePreviewFrame = {
	containerClass: string;
	imageClass: string;
	width: number;
	height: number;
};

/**
 * Preview frames follow each network’s typical media shape.
 * `object-contain` keeps the full thumbnail visible instead of cropping to 16:9.
 */
export function resolveLaunchShowcasePreviewFrame(
	platform: LaunchShowcasePlatformFilter | string | null | undefined
): LaunchShowcasePreviewFrame {
	const id = platform?.trim().toLowerCase() ?? '';

	if (id === 'tiktok') {
		return {
			containerClass:
				'relative mx-auto mt-2 flex w-full max-w-[13.5rem] justify-center overflow-hidden rounded-lg border border-base-300/70 bg-base-200',
			imageClass: 'h-auto max-h-[24rem] w-full object-contain',
			width: 270,
			height: 480
		};
	}

	if (id === 'youtube') {
		return {
			containerClass:
				'relative mt-2 aspect-video w-full overflow-hidden rounded-lg border border-base-300/70 bg-base-200',
			imageClass: 'h-full w-full object-contain',
			width: 640,
			height: 360
		};
	}

	if (id === 'instagram') {
		return {
			containerClass:
				'relative mx-auto mt-2 flex w-full max-w-[16rem] justify-center overflow-hidden rounded-lg border border-base-300/70 bg-base-200',
			imageClass: 'h-auto max-h-[22rem] w-full object-contain',
			width: 320,
			height: 400
		};
	}

	return {
		containerClass:
			'relative mt-2 flex w-full justify-center overflow-hidden rounded-lg border border-base-300/70 bg-base-200',
		imageClass: 'h-auto max-h-80 w-full object-contain',
		width: 640,
		height: 360
	};
}
