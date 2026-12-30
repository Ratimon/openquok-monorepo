import { describe, expect, it } from 'vitest';

import { launchShowcaseProductPostHasStoredPreview } from './launchShowcaseProductPostStoredPreview';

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