import { describe, expect, it } from 'vitest';

import {
	buildLaunchShowcaseProductPostExportRecord,
	launchShowcaseProductPostExportAsCsv,
	launchShowcaseProductPostExportForAgent
} from '$lib/launch-showcase/utils/product/launchShowcaseProductPostExport';

const post = {
	id: 'post-abc-123',
	platform: 'youtube' as const,
	title: 'Launch video',
	caption: 'Demo caption',
	postUrl: 'https://www.youtube.com/watch?v=demo',
	mediaKind: 'video' as const,
	previewImageUrl: null
};

const context = {
	listingSlug: 'openquok-chart-demo',
	productName: 'OpenQuok Chart Demo',
	postGroupId: 'group-1',
	publishedAt: '2026-01-01T00:00:00.000Z',
	onChart: true,
	communityNotes: [
		{
			id: 'note-1',
			questionText: 'Why is this working?',
			body: 'Seed note body',
			authorUserId: 'user-1',
			authorProductProfileId: null,
			createdAt: '2026-01-02T00:00:00.000Z',
			score: 0,
			ratingCount: 0,
			viewerRating: null
		}
	]
};

describe('launchShowcaseProductPostExport', () => {
	it('builds JSON record with community notes', () => {
		const record = buildLaunchShowcaseProductPostExportRecord(post, context);
		expect(record.post.platform).toBe('YouTube');
		expect(record.communityNotes).toHaveLength(1);
		expect(record.communityNotes[0]?.questionText).toBe('Why is this working?');
	});

	it('CSV includes a header row and embedded notes JSON', () => {
		const record = buildLaunchShowcaseProductPostExportRecord(post, context);
		const csv = launchShowcaseProductPostExportAsCsv(record);
		const [header, row] = csv.trim().split('\n');
		expect(header).toContain('community_notes_json');
		expect(row).toContain('Seed note body');
	});

	it('agent export includes post and note sections', () => {
		const record = buildLaunchShowcaseProductPostExportRecord(post, context);
		const md = launchShowcaseProductPostExportForAgent(record);
		expect(md).toContain('## Post');
		expect(md).toContain('## Community notes');
		expect(md).toContain('Why is this working?');
	});
});