import { describe, expect, it } from 'vitest';

import { groupPublicChartChannelsByIdentifier } from '$lib/launch-showcase/utils/product/groupPublicChartChannelsByIdentifier';

describe('groupPublicChartChannelsByIdentifier', () => {
	it('groups channels by provider identifier', () => {
		const groups = groupPublicChartChannelsByIdentifier([
			{
				identifier: 'facebook',
				platform: 'facebook',
				label: 'Page A',
				displayHandle: null,
				profileUrl: 'https://facebook.com/a',
				pictureUrl: null
			},
			{
				identifier: 'facebook',
				platform: 'facebook',
				label: 'Page B',
				displayHandle: null,
				profileUrl: 'https://facebook.com/b',
				pictureUrl: null
			},
			{
				identifier: 'x',
				platform: 'x',
				label: 'OpenQuok',
				displayHandle: '@openquok',
				profileUrl: 'https://x.com/openquok',
				pictureUrl: null
			}
		]);

		expect(groups).toHaveLength(2);
		const fb = groups.find((g) => g.identifier === 'facebook');
		expect(fb?.channels).toHaveLength(2);
	});
});