import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
import {
	launchShowcaseProductPostHasStoredPreview,
	publicLaunchShowcaseProductPostDisplayMode,
	resolveLaunchShowcasePreviewFrame,
	resolveLaunchShowcasePreviewLoadingContainerClass
} from '$lib/launch-showcase/utils/product/launchShowcaseProductPostPreview';

const TIKTOK_COVER = 'https://cdn.example.test/launch-showcase/tiktok-cover.webp';
const IG_THUMB = 'https://cdn.example.test/launch-showcase/ig-feed.webp';

/** Same branches as LaunchShowcasePublicProductPostCard / PostThreadCard $derived preview fields. */
function publicPostPreviewBranches(
	post: Pick<LaunchShowcaseProductPostViewModel, 'displayMode' | 'mediaKind' | 'previewImageUrl'>
) {
	const previewImageUrl = post.previewImageUrl?.trim() || null;
	const useEmbed = post.displayMode === 'embed';
	const hasStoredPreview = launchShowcaseProductPostHasStoredPreview({
		mediaKind: post.mediaKind,
		previewImageUrl
	});
	return {
		previewImageUrl,
		useEmbed,
		hasStoredPreview,
		showPreviewImage: !useEmbed && hasStoredPreview,
		embedFallbackPreviewUrl: hasStoredPreview ? previewImageUrl : null
	};
}

describe('launchShowcaseProductPostHasStoredPreview', () => {
	it('returns true for image/video posts with a preview URL', () => {
		expect(
			launchShowcaseProductPostHasStoredPreview({
				mediaKind: 'image',
				previewImageUrl: 'https://cdn.example.test/p.webp'
			})
		).toBe(true);
		expect(
			launchShowcaseProductPostHasStoredPreview({
				mediaKind: 'video',
				previewImageUrl: ' https://cdn.example.test/p.webp '
			})
		).toBe(true);
	});

	it('returns false without URL or for non-visual media kinds', () => {
		expect(
			launchShowcaseProductPostHasStoredPreview({ mediaKind: 'image', previewImageUrl: null })
		).toBe(false);
		expect(
			launchShowcaseProductPostHasStoredPreview({
				mediaKind: 'text',
				previewImageUrl: 'https://cdn.example.test/p.webp'
			})
		).toBe(false);
	});
});

describe('publicLaunchShowcaseProductPostDisplayMode', () => {
	it('uses embed for platforms with oEmbed support', () => {
		expect(publicLaunchShowcaseProductPostDisplayMode('instagram')).toBe('embed');
		expect(publicLaunchShowcaseProductPostDisplayMode('facebook')).toBe('embed');
		expect(publicLaunchShowcaseProductPostDisplayMode('threads')).toBe('embed');
	});

	it('uses API fallback for thumbnail-first platforms', () => {
		expect(publicLaunchShowcaseProductPostDisplayMode('x')).toBe('apiFallback');
		expect(publicLaunchShowcaseProductPostDisplayMode('youtube')).toBe('apiFallback');
		expect(publicLaunchShowcaseProductPostDisplayMode('tiktok')).toBe('apiFallback');
	});

	it('honors preferApiFallback', () => {
		expect(
			publicLaunchShowcaseProductPostDisplayMode('instagram', { preferApiFallback: true })
		).toBe('apiFallback');
	});
});

describe('resolveLaunchShowcasePreviewFrame', () => {
	it('uses a portrait contain frame for TikTok', () => {
		const frame = resolveLaunchShowcasePreviewFrame('tiktok');
		expect(frame.width).toBe(270);
		expect(frame.height).toBe(480);
		expect(frame.imageClass).toContain('object-contain');
		expect(frame.containerClass).toContain('max-w-[13.5rem]');
	});

	it('uses a portrait contain frame sized for Instagram feed posts', () => {
		const frame = resolveLaunchShowcasePreviewFrame('instagram');
		expect(frame.width).toBe(320);
		expect(frame.height).toBe(400);
		expect(frame.imageClass).toContain('object-contain');
		expect(frame.containerClass).toContain('max-w-[16rem]');
	});

	it('uses a 16:9 contain frame for YouTube', () => {
		const frame = resolveLaunchShowcasePreviewFrame('youtube');
		expect(frame.containerClass).toContain('aspect-video');
		expect(frame.imageClass).toContain('object-contain');
		expect(frame.width).toBe(640);
		expect(frame.height).toBe(360);
	});

	it('uses 4:3 aspect for Threads', () => {
		const frame = resolveLaunchShowcasePreviewFrame('threads');
		expect(frame.containerClass).toContain('aspect-[4/3]');
		expect(frame.imageClass).toContain('object-contain');
	});

	it('preserves intrinsic ratio for mixed-format platforms', () => {
		const frame = resolveLaunchShowcasePreviewFrame('x');
		expect(frame.imageClass).toContain('object-contain');
		expect(frame.imageClass).not.toContain('object-cover');
		expect(frame.containerClass).toContain('aspect-video');
	});

	it('aligns loading shell width with TikTok frame', () => {
		expect(resolveLaunchShowcasePreviewLoadingContainerClass('tiktok')).toContain('max-w-[13.5rem]');
	});

	it('aligns loading shell width with Instagram frame', () => {
		expect(resolveLaunchShowcasePreviewLoadingContainerClass('instagram')).toContain('max-w-[16rem]');
	});
});

describe('public product post preview branches', () => {
	it('shows a direct thumbnail for TikTok video posts with a persisted preview', () => {
		const displayMode = publicLaunchShowcaseProductPostDisplayMode('tiktok');
		const preview = publicPostPreviewBranches({
			displayMode,
			mediaKind: 'video',
			previewImageUrl: TIKTOK_COVER
		});

		expect(displayMode).toBe('apiFallback');
		expect(preview.useEmbed).toBe(false);
		expect(preview.showPreviewImage).toBe(true);
		expect(preview.embedFallbackPreviewUrl).toBe(TIKTOK_COVER);
		expect(preview.previewImageUrl).toBe(TIKTOK_COVER);

		const frame = resolveLaunchShowcasePreviewFrame('tiktok');
		expect(frame.width).toBe(270);
		expect(frame.height).toBe(480);
	});

	it('routes Instagram image previews through embed fallback, not the standalone img branch', () => {
		const displayMode = publicLaunchShowcaseProductPostDisplayMode('instagram');
		const preview = publicPostPreviewBranches({
			displayMode,
			mediaKind: 'image',
			previewImageUrl: IG_THUMB
		});

		expect(displayMode).toBe('embed');
		expect(preview.useEmbed).toBe(true);
		expect(preview.showPreviewImage).toBe(false);
		expect(preview.embedFallbackPreviewUrl).toBe(IG_THUMB);

		const frame = resolveLaunchShowcasePreviewFrame('instagram');
		expect(frame.containerClass).toContain('max-w-[16rem]');
		expect(frame.imageClass).toContain('object-contain');
	});

	it('trims preview URLs and hides non-visual media kinds', () => {
		const preview = publicPostPreviewBranches({
			displayMode: 'apiFallback',
			mediaKind: 'text',
			previewImageUrl: ` ${IG_THUMB} `
		});
		expect(preview.previewImageUrl).toBe(IG_THUMB);
		expect(preview.hasStoredPreview).toBe(false);
		expect(preview.showPreviewImage).toBe(false);
	});
});