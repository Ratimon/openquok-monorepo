import { describe, expect, it } from 'vitest';

import {
	buildProviderCoverClearPatch,
	buildProviderCoverPathPatch,
	deferredProviderCoverKindForIdentifier
} from '$lib/posts/utils/composer/deferredProviderCover';

describe('deferredProviderCover', () => {
	it('maps channel identifiers to cover kinds', () => {
		expect(deferredProviderCoverKindForIdentifier('x')).toBe('x_article_cover');
		expect(deferredProviderCoverKindForIdentifier('YouTube')).toBe('youtube_thumbnail');
		expect(deferredProviderCoverKindForIdentifier('devto')).toBe('devto_main_image');
		expect(deferredProviderCoverKindForIdentifier('tiktok')).toBeNull();
	});

	it('builds nested provider settings patches', () => {
		expect(buildProviderCoverPathPatch('x_article_cover', 'org/a.jpg')).toEqual({
			x: { articleCover: { path: 'org/a.jpg' } }
		});
		expect(buildProviderCoverPathPatch('youtube_thumbnail', 't.png')).toEqual({
			youtube: { thumbnail: { path: 't.png' } }
		});
		expect(buildProviderCoverClearPatch('devto_main_image')).toEqual({
			devto: { mainImage: undefined }
		});
	});
});