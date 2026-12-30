import { describe, expect, it } from 'vitest';

import { listAvailablePublicChannels } from '$lib/content/constants/channels';
import { getAspectPresetById } from '$lib/ui/canvas-editor/utils/aspectRatioPresets';
import {
	intrinsicSizeAtWidth,
	normalizeLaunchShowcasePlatform,
	normalizeProviderIdentifier,
	PUBLIC_CHANNEL_SLUG_PROVIDER_IDENTIFIER,
	resolveProviderPreviewAspectPresetId,
	resolvePublicChannelSlugAspectPresetId,
	resolveShowcaseAspectPreset,
	resolveShowcaseAspectPresetId,
	SHOWCASE_PLATFORM_DEFAULT_PRESET_ID,
	tailwindAspectClassForPreset
} from '$lib/social/platformMediaLayout';

describe('platformMediaLayout', () => {
	it('maps every launch showcase platform to a preset id', () => {
		const platforms = Object.keys(SHOWCASE_PLATFORM_DEFAULT_PRESET_ID) as Array<
			keyof typeof SHOWCASE_PLATFORM_DEFAULT_PRESET_ID
		>;
		expect(platforms).toHaveLength(6);
		for (const platform of platforms) {
			expect(resolveShowcaseAspectPresetId(platform)).toBe(
				SHOWCASE_PLATFORM_DEFAULT_PRESET_ID[platform]
			);
		}
	});

	it('normalizes platform strings', () => {
		expect(normalizeLaunchShowcasePlatform(' TikTok ')).toBe('tiktok');
		expect(normalizeLaunchShowcasePlatform('linkedin')).toBeNull();
		expect(normalizeProviderIdentifier('Twitter')).toBe('x');
	});

	it('derives intrinsic size from preset ratio', () => {
		const preset = resolveShowcaseAspectPreset('tiktok');
		const size = intrinsicSizeAtWidth(preset, 270);
		expect(size.width).toBe(270);
		expect(size.height).toBe(480);
		expect(preset.ratioW / preset.ratioH).toBeCloseTo(size.width / size.height, 5);
	});

	it('uses aspect-video for 16:9 presets', () => {
		const preset = resolveShowcaseAspectPreset('youtube');
		expect(tailwindAspectClassForPreset(preset)).toBe('aspect-video');
	});

	it('uses explicit aspect fraction for Threads 4:3', () => {
		const preset = resolveShowcaseAspectPreset('threads');
		expect(preset.ratioW).toBe(4);
		expect(preset.ratioH).toBe(3);
		expect(tailwindAspectClassForPreset(preset)).toBe('aspect-[4/3]');
	});

	it('resolves non-showcase providers from the channels catalog', () => {
		expect(resolveProviderPreviewAspectPresetId('linkedin')).toBe('li-share');
		expect(resolveProviderPreviewAspectPresetId('linkedin-page')).toBe('li-share');
		expect(resolveProviderPreviewAspectPresetId('reddit')).toBe('4:3');
		expect(resolveProviderPreviewAspectPresetId('bluesky')).toBe('bluesky-landscape-169');
		expect(resolveProviderPreviewAspectPresetId('devto')).toBe('devto-cover');
		expect(resolveProviderPreviewAspectPresetId('skool')).toBe('skool-landscape-169');
	});

	it('resolves every available public channel slug to a known preset', () => {
		const channels = listAvailablePublicChannels().filter(
			(page) => (page.channelKind ?? 'social') === 'social'
		);
		expect(channels.length).toBeGreaterThan(0);

		for (const channel of channels) {
			expect(PUBLIC_CHANNEL_SLUG_PROVIDER_IDENTIFIER[channel.slug]).toBeDefined();
			const presetId = resolvePublicChannelSlugAspectPresetId(channel.slug);
			expect(() => getAspectPresetById(presetId)).not.toThrow();
			const preset = getAspectPresetById(presetId);
			expect(preset.ratioW).toBeGreaterThan(0);
			expect(preset.ratioH).toBeGreaterThan(0);
		}
	});
});