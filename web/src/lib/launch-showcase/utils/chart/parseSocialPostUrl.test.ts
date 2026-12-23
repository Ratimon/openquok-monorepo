import { describe, expect, it } from 'vitest';

import { parseSocialPostUrl } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

describe('parseSocialPostUrl', () => {
	it('parses X status URLs', () => {
		expect(parseSocialPostUrl('https://x.com/user/status/1234567890')).toEqual({
			platform: 'x',
			externalId: '1234567890'
		});
	});
});