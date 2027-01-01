import { describe, expect, it } from 'vitest';

import { normalizeLaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/utils/product/normalizeLaunchShowcaseProductPageVm';
import { GetLaunchProductPageWithVisualPostPreviewsStub } from '$tests/utils/GetSuccessfulLaunchProductPageVmStub';

describe('normalizeLaunchShowcaseProductPageViewModel', () => {
	it('trims preview URLs and assigns embed vs apiFallback per platform', () => {
		const raw = GetLaunchProductPageWithVisualPostPreviewsStub({
			postGroups: [
				{
					id: 'post-group-visual',
					onChart: true,
					publishedAt: '2026-04-01T12:00:00.000Z',
					communityNotes: [],
					posts: [
						{
							id: 'post-tiktok',
							platform: 'tiktok',
							title: null,
							caption: 'Launch clip',
							postUrl: 'https://www.tiktok.com/@openquok/video/9001',
							mediaKind: 'video',
							previewImageUrl: ' https://cdn.example.test/tiktok-cover.webp ',
							displayMode: 'embed'
						},
						{
							id: 'post-ig',
							platform: 'instagram',
							title: null,
							caption: 'Carousel still',
							postUrl: 'https://www.instagram.com/p/ABC123/',
							mediaKind: 'image',
							previewImageUrl: 'https://cdn.example.test/ig.webp',
							displayMode: 'apiFallback'
						}
					]
				}
			]
		});

		const vm = normalizeLaunchShowcaseProductPageViewModel(raw);
		const [tiktok, instagram] = vm.postGroups[0]!.posts;

		expect(tiktok.previewImageUrl).toBe('https://cdn.example.test/tiktok-cover.webp');
		expect(tiktok.displayMode).toBe('apiFallback');

		expect(instagram.previewImageUrl).toBe('https://cdn.example.test/ig.webp');
		expect(instagram.displayMode).toBe('embed');
	});

	it('forces apiFallback on all posts for owner preview listings', () => {
		const raw = GetLaunchProductPageWithVisualPostPreviewsStub({
			isOwnerPreview: true
		});
		const vm = normalizeLaunchShowcaseProductPageViewModel(raw);
		for (const group of vm.postGroups) {
			for (const post of group.posts) {
				expect(post.displayMode).toBe('apiFallback');
			}
		}
	});
});