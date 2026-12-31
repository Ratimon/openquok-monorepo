import { describe, expect, it } from 'vitest';

import {
	checkFacebookLaunchValidity,
	readFacebookLaunchSettings
} from '$lib/ui/components/posts/providers/facebook/facebook.provider';

describe('checkFacebookLaunchValidity', () => {
	it('rejects follow-up comments for Facebook Stories', () => {
		expect(
			checkFacebookLaunchValidity({
				settings: { facebook: { postType: 'story' } },
				media: [{ id: 'm1', path: 'uploads/story.jpg' }],
				threadReplies: [{ id: 'r1', message: 'Nice!', delaySeconds: 0 }]
			})
		).toBe('Follow-up comments are not supported for Facebook Stories');
	});

	it('accepts embedded URLs without a scheme after normalization', () => {
		expect(
			checkFacebookLaunchValidity({
				settings: { facebook: { url: 'https:www.example.com' } },
				media: []
			})
		).toBe(true);
	});

	it('reads isAiGenerated from nested facebook settings', () => {
		expect(readFacebookLaunchSettings({ facebook: { isAiGenerated: true } })).toEqual({
			postType: 'post',
			isAiGenerated: true
		});
	});

	it('allows Facebook Stories without follow-up replies', () => {
		expect(
			checkFacebookLaunchValidity({
				settings: { facebook: { postType: 'story' } },
				media: [{ id: 'm1', path: 'uploads/story.jpg' }],
				threadReplies: []
			})
		).toBe(true);
	});
});
