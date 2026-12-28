import { describe, expect, it } from 'vitest';

import { resolveLaunchProductPublicSocialSurface } from '$lib/launch-showcase/utils/product/resolveLaunchProductPublicSocialSurface';

describe('resolveLaunchProductPublicSocialSurface', () => {
	it('drops profile social_x when a verified X channel exists', () => {
		const surface = resolveLaunchProductPublicSocialSurface({
			connectedChannels: [
				{
					identifier: 'x',
					platform: 'x',
					label: 'OpenQuok',
					displayHandle: '@openquok',
					profileUrl: 'https://x.com/openquok',
					pictureUrl: null
				}
			],
			socialLinks: [
				{ key: 'social_x', label: 'X', url: 'https://x.com/openquok' },
				{ key: 'social_github', label: 'GitHub', url: 'https://github.com/openquok' }
			]
		});

		expect(surface.verifiedChannels).toHaveLength(1);
		expect(surface.moreLinks.map((l) => l.key)).toEqual(['social_github']);
	});
});