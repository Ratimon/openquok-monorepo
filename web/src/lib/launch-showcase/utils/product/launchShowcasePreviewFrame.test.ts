import { describe, expect, it } from 'vitest';

import { resolveLaunchShowcasePreviewFrame } from '$lib/launch-showcase/utils/product/launchShowcasePreviewFrame';

describe('resolveLaunchShowcasePreviewFrame', () => {
	it('uses a portrait contain frame for TikTok', () => {
		const frame = resolveLaunchShowcasePreviewFrame('tiktok');
		expect(frame.width).toBe(270);
		expect(frame.height).toBe(480);
		expect(frame.imageClass).toContain('object-contain');
		expect(frame.containerClass).toContain('max-w-[13.5rem]');
	});

	it('uses a 16:9 contain frame for YouTube', () => {
		const frame = resolveLaunchShowcasePreviewFrame('youtube');
		expect(frame.containerClass).toContain('aspect-video');
		expect(frame.imageClass).toContain('object-contain');
		expect(frame.width).toBe(640);
		expect(frame.height).toBe(360);
	});

	it('preserves intrinsic ratio for mixed-format platforms', () => {
		const frame = resolveLaunchShowcasePreviewFrame('x');
		expect(frame.imageClass).toContain('object-contain');
		expect(frame.imageClass).not.toContain('object-cover');
	});
});
