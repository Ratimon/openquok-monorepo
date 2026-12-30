import { describe, expect, it, vi } from 'vitest';

import { loadOwnedPostPreviewFromChannel } from '$lib/launch-showcase/utils/submit/loadOwnedPostPreviewFromChannel';

describe('loadOwnedPostPreviewFromChannel', () => {
	it('returns lead post when preview API succeeds', async () => {
		const previewOwnedPostForSubmit = vi.fn().mockResolvedValue({
			ok: true,
			preview: {
				platform: 'tiktok',
				title: 'Title',
				caption: 'Caption text',
				postUrl: 'https://www.tiktok.com/@x/video/1',
				mediaKind: 'video',
				previewImageUrl: null,
				previewImageSourceUrl: 'https://p16.tiktokcdn.com/cover.jpg'
			}
		});

		const result = await loadOwnedPostPreviewFromChannel({
			organizationId: 'org-1',
			postUrl: 'https://www.tiktok.com/@x/video/1',
			integrationId: 'int-1',
			previewOwnedPostForSubmit
		});

		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.leadPost.caption).toBe('Caption text');
			expect(result.leadPost.previewImageSourceUrl).toBe('https://p16.tiktokcdn.com/cover.jpg');
			expect(result.missingPreviewImage).toBe(false);
		}
	});

	it('surfaces API errors', async () => {
		const result = await loadOwnedPostPreviewFromChannel({
			organizationId: 'org-1',
			postUrl: 'https://www.tiktok.com/@x/video/1',
			integrationId: 'int-1',
			previewOwnedPostForSubmit: vi.fn().mockResolvedValue({ ok: false, error: 'Not found' })
		});
		expect(result).toEqual({ ok: false, error: 'Not found' });
	});
});