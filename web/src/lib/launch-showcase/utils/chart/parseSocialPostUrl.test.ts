import { describe, expect, it } from 'vitest';

import { parseSocialPostUrl } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

describe('parseSocialPostUrl', () => {
	it('parses X status URLs', () => {
		expect(parseSocialPostUrl('https://x.com/user/status/1234567890')).toEqual({
			platform: 'x',
			externalId: '1234567890'
		});
	});

	it('parses Facebook pfbid permalinks with graph lookup', () => {
		const url =
			'https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&id=61591368794883';
		expect(parseSocialPostUrl(url)).toEqual({
			platform: 'facebook',
			externalId: url,
			graphLookupUrl: url
		});
	});
});