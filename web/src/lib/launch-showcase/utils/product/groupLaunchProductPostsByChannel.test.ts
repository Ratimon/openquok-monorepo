import { describe, expect, it } from 'vitest';

import { groupLaunchProductPostsByChannel } from '$lib/launch-showcase/utils/product/groupLaunchProductPostsByChannel';
import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';

function post(
	id: string,
	platform: LaunchShowcaseProductPostViewModel['platform']
): LaunchShowcaseProductPostViewModel {
	return {
		id,
		platform,
		title: null,
		caption: 'Caption',
		postUrl: `https://example.com/${id}`,
		mediaKind: 'text'
	};
}

describe('groupLaunchProductPostsByChannel', () => {
	it('buckets posts by platform and marks one notes anchor per group', () => {
		const sections = groupLaunchProductPostsByChannel({
			connectedChannels: [
				{
					identifier: 'facebook',
					platform: 'facebook',
					label: 'Openquok',
					displayHandle: null,
					profileUrl: 'https://facebook.com/openquok',
					pictureUrl: null
				},
				{
					identifier: 'x',
					platform: 'x',
					label: 'Openquok',
					displayHandle: '@openquok',
					profileUrl: 'https://x.com/openquok',
					pictureUrl: null
				}
			],
			postGroups: [
				{
					id: 'g1',
					onChart: true,
					publishedAt: '2026-09-19T12:00:00.000Z',
					posts: [post('p-fb', 'facebook'), post('p-x', 'x')],
					communityNotes: []
				}
			]
		});

		expect(sections).toHaveLength(2);
		const fb = sections.find((s) => s.platform === 'facebook');
		expect(fb?.channelLabel).toBe('Openquok');
		expect(fb?.items).toHaveLength(1);
		expect(fb?.items[0]?.isNotesAnchor).toBe(true);

		const xSection = sections.find((s) => s.platform === 'x');
		expect(xSection?.items[0]?.isNotesAnchor).toBe(false);
		expect(xSection?.items[0]?.notesAnchorPostId).toBe('p-fb');
	});
});