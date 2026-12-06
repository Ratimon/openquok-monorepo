import { describe, expect, it } from 'vitest';

import {
	isXArticleLaunchSettings,
	readXLaunchSettings
} from '$lib/ui/components/posts/providers/x/xLaunchSettings';

describe('readXLaunchSettings', () => {
	it('reads article fields from nested x bucket', () => {
		const settings = readXLaunchSettings({
			x: {
				postType: 'article',
				articleTitle: 'My article',
				articleStatus: 'published',
				articleCover: { path: 'media/cover.jpg' }
			}
		});
		expect(settings.postType).toBe('article');
		expect(settings.articleTitle).toBe('My article');
		expect(settings.articleStatus).toBe('published');
		expect(settings.articleCover?.path).toBe('media/cover.jpg');
		expect(isXArticleLaunchSettings(settings)).toBe(true);
	});

	it('reads flat snake_case article keys', () => {
		const settings = readXLaunchSettings({
			post_type: 'article',
			article_title: 'T',
			article_status: 'draft'
		});
		expect(settings.postType).toBe('article');
		expect(settings.articleTitle).toBe('T');
		expect(settings.articleStatus).toBe('draft');
	});
});