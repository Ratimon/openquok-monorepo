import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';
import {
	DEFAULT_ASPECT_RATIO_ID,
	defaultAspectRatioIdForComposer,
	getAspectPresetById,
	type AspectRatioPreset
} from '$lib/ui/canvas-editor/utils/aspectRatioPresets';

/** Composer feed-style preview card width (px). */
export const COMPOSER_PREVIEW_FEED_MAX_WIDTH_PX = 340;

/** Composer vertical phone frame (Stories, TikTok-style). */
export const COMPOSER_PREVIEW_VERTICAL_PHONE_MAX_WIDTH_PX = 292;

/** Launch showcase product card narrow column (matches `w-[13.5rem]`). */
export const SHOWCASE_VERTICAL_THUMB_MAX_WIDTH_REM = 13.5;

/** Launch showcase portrait feed thumb (Instagram 4:5). */
export const SHOWCASE_PORTRAIT_FEED_MAX_WIDTH_REM = 16;

const LAUNCH_SHOWCASE_PLATFORMS = new Set<LaunchShowcasePlatformFilter>([
	'x',
	'facebook',
	'instagram',
	'threads',
	'tiktok',
	'youtube'
]);

/** Default aspect preset per launch-directory platform (aligned with composer + photo editor). */
export const SHOWCASE_PLATFORM_DEFAULT_PRESET_ID: Readonly<
	Record<LaunchShowcasePlatformFilter, string>
> = {
	tiktok: 'tt-video',
	youtube: 'yt-thumbnail',
	instagram: 'ig-feed-45',
	threads: '4:3',
	facebook: 'fb-post-landscape',
	x: 'x-image-169'
};

/**
 * `/channels` social catalog slugs → integration `identifier` for aspect presets.
 * Keep in sync with `catalog/platforms/*` seeds (`platformId` / OAuth identifiers).
 */
export const PUBLIC_CHANNEL_SLUG_PROVIDER_IDENTIFIER: Readonly<Record<string, string>> = {
	bluesky: 'bluesky',
	devto: 'devto',
	facebook: 'facebook',
	instagram: 'instagram',
	linkedin: 'linkedin',
	reddit: 'reddit',
	skool: 'skool',
	threads: 'threads',
	tiktok: 'tiktok',
	x: 'x',
	youtube: 'youtube'
};

/**
 * Composer-aligned defaults where photo-editor “first preset in group” differs from post preview UI.
 */
const PROVIDER_PREVIEW_ASPECT_PRESET_OVERRIDES: Readonly<Record<string, string>> = {
	bluesky: 'bluesky-landscape-169',
	devto: 'devto-cover',
	facebook: 'fb-post-landscape',
	instagram: 'ig-feed-45',
	'instagram-business': 'ig-feed-45',
	'instagram-standalone': 'ig-feed-45',
	linkedin: 'li-share',
	'linkedin-page': 'li-share',
	reddit: '4:3',
	skool: 'skool-landscape-169',
	threads: '4:3',
	tiktok: 'tt-video',
	x: 'x-image-169',
	twitter: 'x-image-169',
	youtube: 'yt-thumbnail'
};

export type ShowcasePreviewHints = {
	mediaKind?: 'video' | 'image' | 'text';
};

export function normalizeProviderIdentifier(
	identifier: string | null | undefined
): string {
	const id = identifier?.trim().toLowerCase() ?? '';
	if (id === 'twitter') return 'x';
	return id;
}

export function normalizeLaunchShowcasePlatform(
	platform: LaunchShowcasePlatformFilter | string | null | undefined
): LaunchShowcasePlatformFilter | null {
	const id = platform?.trim().toLowerCase() ?? '';
	if (!id || !LAUNCH_SHOWCASE_PLATFORMS.has(id as LaunchShowcasePlatformFilter)) {
		return null;
	}
	return id as LaunchShowcasePlatformFilter;
}

/**
 * Default aspect preset for a connected channel (`identifier`) or `/channels/{slug}` platform.
 * Launch chart platforms use {@link SHOWCASE_PLATFORM_DEFAULT_PRESET_ID}; other catalog channels use overrides + photo editor groups.
 */
export function resolveProviderPreviewAspectPresetId(
	providerIdentifier: string | null | undefined
): string {
	const id = normalizeProviderIdentifier(providerIdentifier);
	if (!id) return DEFAULT_ASPECT_RATIO_ID;

	const showcasePlatform = normalizeLaunchShowcasePlatform(id);
	if (showcasePlatform) {
		return SHOWCASE_PLATFORM_DEFAULT_PRESET_ID[showcasePlatform];
	}

	const override = PROVIDER_PREVIEW_ASPECT_PRESET_OVERRIDES[id];
	if (override) return override;

	return defaultAspectRatioIdForComposer('custom', id);
}

export function resolveProviderPreviewAspectPreset(
	providerIdentifier: string | null | undefined
): AspectRatioPreset {
	return getAspectPresetById(resolveProviderPreviewAspectPresetId(providerIdentifier));
}

export function resolvePublicChannelSlugAspectPresetId(
	slug: string | null | undefined
): string {
	const key = slug?.trim().toLowerCase() ?? '';
	const provider = PUBLIC_CHANNEL_SLUG_PROVIDER_IDENTIFIER[key];
	if (!provider) return DEFAULT_ASPECT_RATIO_ID;
	return resolveProviderPreviewAspectPresetId(provider);
}

export function resolvePublicChannelSlugAspectPreset(
	slug: string | null | undefined
): AspectRatioPreset {
	return getAspectPresetById(resolvePublicChannelSlugAspectPresetId(slug));
}

export function resolveShowcaseAspectPresetId(
	platform: LaunchShowcasePlatformFilter | string | null | undefined,
	_hints?: ShowcasePreviewHints
): string {
	const normalized = normalizeLaunchShowcasePlatform(platform);
	if (!normalized) return DEFAULT_ASPECT_RATIO_ID;
	return SHOWCASE_PLATFORM_DEFAULT_PRESET_ID[normalized];
}

export function resolveShowcaseAspectPreset(
	platform: LaunchShowcasePlatformFilter | string | null | undefined,
	hints?: ShowcasePreviewHints
): AspectRatioPreset {
	return getAspectPresetById(resolveShowcaseAspectPresetId(platform, hints));
}

export function intrinsicSizeAtWidth(
	preset: AspectRatioPreset,
	maxWidthPx: number
): { width: number; height: number } {
	const width = Math.max(1, Math.round(maxWidthPx));
	const height = Math.max(1, Math.round((width * preset.ratioH) / preset.ratioW));
	return { width, height };
}

export function aspectRatioIsPortrait(preset: AspectRatioPreset): boolean {
	return preset.ratioW < preset.ratioH;
}

export function tailwindAspectClassForPreset(preset: AspectRatioPreset): string {
	if (preset.ratioW === 16 && preset.ratioH === 9) return 'aspect-video';
	return `aspect-[${preset.ratioW}/${preset.ratioH}]`;
}

/** Imported CDN/R2 thumbs should never be cover-cropped in launch showcase. */
export const LAUNCH_SHOWCASE_IMPORTED_THUMB_IMAGE_CLASS = 'object-contain';

export function launchShowcaseListThumbImageClass(): string {
	return `h-full w-full ${LAUNCH_SHOWCASE_IMPORTED_THUMB_IMAGE_CLASS}`;
}