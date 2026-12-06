import { describe, expect, it } from 'vitest';

import { checkXLaunchMediaValidity } from '$lib/ui/components/posts/providers/x/x.provider';

describe('checkXLaunchMediaValidity', () => {
	it('rejects video on articles', () => {
		const result = checkXLaunchMediaValidity(
			[{ path: 'https://cdn.example/clip.mp4' }],
			{ postType: 'article', articleTitle: 'T', articleStatus: 'draft' }
		);
		expect(result).toBe('X articles only support images.');
	});

	it('rejects GIF on articles', () => {
		const result = checkXLaunchMediaValidity(
			[{ path: 'https://cdn.example/fun.gif' }],
			{ postType: 'article', articleTitle: 'T', articleStatus: 'draft' }
		);
		expect(result).toBe('GIF images are not supported on X articles.');
	});
});