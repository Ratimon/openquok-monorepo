import { describe, expect, it } from 'vitest';

import { listPublicDirectoryChannelsForHub } from '$lib/content/constants/channels';

import { compareRowCtaBannerIcons } from '$lib/ui/templates/banners/compareRowCtaBannerIcons';

describe('compareRowCtaBannerIcons', () => {
	it('returns directory catalog icons for directory_channels', () => {
		const icons = compareRowCtaBannerIcons('directory_channels');
		const expected = listPublicDirectoryChannelsForHub().map((channel) => channel.icon);

		expect(icons).toEqual(expected.slice(0, 10));
		expect(icons!.length).toBeGreaterThan(0);
	});
});