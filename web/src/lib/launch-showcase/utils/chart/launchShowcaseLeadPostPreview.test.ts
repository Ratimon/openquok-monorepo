import { describe, expect, it } from 'vitest';

import { icons } from '$data/icons';

import {
	buildLaunchShowcaseLeadPostPreview,
	resolveLaunchShowcaseLeadPostPlatformIconName,
	resolveLaunchShowcaseLeadPostPlatformLabel
} from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';

describe('launchShowcaseLeadPostPreview', () => {
	it('prefers lead post title, then business name, then slug', () => {
		const withTitle = buildLaunchShowcaseLeadPostPreview({
			leadPost: {
				platform: 'x',
				title: '  Hook line  ',
				caption: null,
				postUrl: 'https://x.com/a',
				mediaKind: 'text',
				previewImageUrl: null
			},
			businessName: 'Acme',
			listingSlug: 'acme'
		});
		expect(withTitle.titleText).toBe('Hook line');

		const fallbackName = buildLaunchShowcaseLeadPostPreview({
			leadPost: {
				platform: 'tiktok',
				title: '  ',
				caption: null,
				postUrl: 'https://t',
				mediaKind: 'video',
				previewImageUrl: null
			},
			businessName: 'Acme',
			listingSlug: 'acme-slug'
		});
		expect(fallbackName.titleText).toBe('Acme');

		const fallbackSlug = buildLaunchShowcaseLeadPostPreview({
			leadPost: null,
			businessName: '',
			listingSlug: 'acme-slug'
		});
		expect(fallbackSlug.titleText).toBe('acme-slug');
	});

	it('trims caption and maps platform labels', () => {
		const preview = buildLaunchShowcaseLeadPostPreview({
			leadPost: {
				platform: 'youtube',
				title: null,
				caption: '  Watch the demo  ',
				postUrl: 'https://youtube.com/watch',
				mediaKind: 'video',
				previewImageUrl: null
			},
			businessName: 'Acme',
			listingSlug: 'acme'
		});
		expect(preview.captionText).toBe('Watch the demo');
		expect(preview.platformLabel).toBe('YouTube');
		expect(preview.platformIconName).toBe(icons.YouTube.name);
		expect(resolveLaunchShowcaseLeadPostPlatformLabel(undefined)).toBeNull();
		expect(resolveLaunchShowcaseLeadPostPlatformIconName('tiktok')).toBe(icons.TikTok.name);
		expect(resolveLaunchShowcaseLeadPostPlatformIconName(undefined)).toBeNull();
	});
});