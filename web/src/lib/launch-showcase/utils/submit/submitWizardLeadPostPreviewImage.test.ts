import { describe, expect, it } from 'vitest';

import {
	resolveSubmitWizardLeadPostPreviewDisplayUrl,
	submitWizardLeadPostHasPreviewImageFields,
	submitWizardLeadPostMissingPreviewImageFields,
	submitWizardLeadPostNeedsProxiedPreviewBlob,
	submitWizardLeadPostShowsPreviewThumbnail,
} from '$lib/launch-showcase/utils/submit/submitWizardLeadPostPreviewImage';

const basePost = {
	platform: 'instagram' as const,
	title: null,
	caption: 'Hello',
	postUrl: 'https://www.instagram.com/reel/abc/',
	mediaKind: 'video' as const,
	previewImageUrl: null,
	previewImageSourceUrl: null,
};

describe('submitWizardLeadPostPreviewImage', () => {
	it('prefers persisted preview URL over proxied blob', () => {
		const post = {
			...basePost,
			previewImageUrl: 'https://cdn.example/preview.webp',
			previewImageSourceUrl: 'https://scontent.cdninstagram.com/x.jpg',
		};
		expect(submitWizardLeadPostNeedsProxiedPreviewBlob(post)).toBe(false);
		expect(
			resolveSubmitWizardLeadPostPreviewDisplayUrl(post, 'blob:http://localhost/abc')
		).toBe('https://cdn.example/preview.webp');
	});

	it('uses proxied blob when only source URL is present', () => {
		const post = {
			...basePost,
			previewImageSourceUrl: 'https://scontent.cdninstagram.com/x.jpg',
		};
		expect(submitWizardLeadPostNeedsProxiedPreviewBlob(post)).toBe(true);
		expect(
			resolveSubmitWizardLeadPostPreviewDisplayUrl(post, 'blob:http://localhost/thumb')
		).toBe('blob:http://localhost/thumb');
		expect(submitWizardLeadPostShowsPreviewThumbnail(post, null)).toBe(false);
		expect(submitWizardLeadPostShowsPreviewThumbnail(post, 'blob:http://localhost/thumb')).toBe(
			true
		);
	});

	it('skips thumbnail for text posts', () => {
		const post = { ...basePost, mediaKind: 'text' as const, previewImageUrl: 'https://cdn/x.webp' };
		expect(submitWizardLeadPostShowsPreviewThumbnail(post, null)).toBe(false);
	});

	it('detects missing preview fields for image posts', () => {
		expect(submitWizardLeadPostMissingPreviewImageFields(basePost)).toBe(true);
		expect(submitWizardLeadPostHasPreviewImageFields(basePost)).toBe(false);
	});

	it('detects preview fields from persisted or source URL', () => {
		const withSource = {
			...basePost,
			previewImageSourceUrl: 'https://scontent.cdninstagram.com/x.jpg',
		};
		expect(submitWizardLeadPostMissingPreviewImageFields(withSource)).toBe(false);
		expect(submitWizardLeadPostHasPreviewImageFields(withSource)).toBe(true);
	});
});