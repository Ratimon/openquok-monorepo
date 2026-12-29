import { describe, expect, it } from 'vitest';

import {
	chartPostFromOwnedPostPreview,
	chartPostFromProductPost,
	chartPostFromWizardPostUrl,
	isSubmitWizardLeadPostCaptionUnresolved,
} from '$lib/launch-showcase/utils/submit/buildSubmitWizardOwnListingLeadPost';

describe('buildSubmitWizardOwnListingLeadPost', () => {
	it('maps product post fields for community preview', () => {
		expect(
			chartPostFromProductPost({
				platform: 'x',
				title: 'Launch day',
				caption: 'We shipped v2 today.',
				postUrl: 'https://x.com/acme/status/1',
				mediaKind: 'text',
			})
		).toEqual({
			platform: 'x',
			title: 'Launch day',
			caption: 'We shipped v2 today.',
			postUrl: 'https://x.com/acme/status/1',
			mediaKind: 'text',
		});
	});

	it('uses pasted URL as caption before step 4 save', () => {
		const url = 'https://x.com/acme/status/99';
		expect(chartPostFromWizardPostUrl(url, { platform: 'x', externalId: '99' })).toEqual({
			platform: 'x',
			title: null,
			caption: url,
			postUrl: url,
			mediaKind: 'text',
		});
	});

	it('detects URL-only caption state', () => {
		const url = 'https://www.facebook.com/permalink.php?story_fbid=pfbid0';
		expect(
			isSubmitWizardLeadPostCaptionUnresolved(url, {
				platform: 'facebook',
				title: null,
				caption: url,
				postUrl: url,
				mediaKind: 'text',
			})
		).toBe(true);
		expect(
			isSubmitWizardLeadPostCaptionUnresolved(url, {
				platform: 'facebook',
				title: null,
				caption: 'ThinkRail + OpenQuok',
				postUrl: url,
				mediaKind: 'text',
			})
		).toBe(false);
	});

	it('maps owned-post preview DTO for step 3 community card', () => {
		expect(
			chartPostFromOwnedPostPreview({
				platform: 'facebook',
				title: null,
				caption: 'ThinkRail + OpenQuok: hello',
				postUrl: 'https://www.facebook.com/permalink.php?story_fbid=pfbid0',
				mediaKind: 'text',
			}).caption
		).toBe('ThinkRail + OpenQuok: hello');
	});
});