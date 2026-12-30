import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseChartRowViewModel } from '$lib/launch-showcase/launch-showcase.types';

import { rankSubmitCommunityChartRows } from '$lib/launch-showcase/utils/chart/rankSubmitCommunityChartRows';

function row(
	overrides: Partial<LaunchShowcaseChartRowViewModel> & Pick<LaunchShowcaseChartRowViewModel, 'entryId' | 'postGroupId'>
): LaunchShowcaseChartRowViewModel {
	return {
		listingSlug: 'acme',
		listingOrganizationId: 'org-1',
		businessName: 'Acme',
		businessLogoUrl: null,
		rank: 1,
		rankDelta: null,
		viewGain: 0,
		commentGain: 0,
		shareGain: 0,
		likeGain: 0,
		gainIsLifetime: false,
		groupPublishedAt: '2026-01-01T00:00:00.000Z',
		showShareMetric: false,
		leadPost: null,
		topNote: null,
		communityNotes: [],
		viewerIsOwner: false,
		viewerIsFollowing: false,
		weekCommunityNoteCount: 0,
		...overrides
	};
}

describe('rankSubmitCommunityChartRows', () => {
	it('excludes own entry ids and viewer-owned rows', () => {
		const rows = [
			row({ entryId: 'own', postGroupId: 'g-own', viewerIsOwner: true }),
			row({ entryId: 'in-set', postGroupId: 'g-set' }),
			row({ entryId: 'other', postGroupId: 'g-other' })
		];
		const ranked = rankSubmitCommunityChartRows(rows, new Set(['in-set']), 'top');
		expect(ranked.map((r) => r.entryId)).toEqual(['other']);
	});

	it('sorts rows with no notes this window before rows that already have notes', () => {
		const rows = [
			row({
				entryId: 'a',
				postGroupId: 'g-a',
				rank: 1,
				weekCommunityNoteCount: 3
			}),
			row({
				entryId: 'b',
				postGroupId: 'g-b',
				rank: 2,
				weekCommunityNoteCount: 0
			}),
			row({
				entryId: 'c',
				postGroupId: 'g-c',
				rank: 3,
				weekCommunityNoteCount: 1
			})
		];
		const ranked = rankSubmitCommunityChartRows(rows, new Set(), 'top');
		expect(ranked.map((r) => r.entryId)).toEqual(['b', 'a', 'c']);
	});

	it('preserves ascending rank within each note-priority group for top sort', () => {
		const rows = [
			row({ entryId: 'a', postGroupId: 'g-a', rank: 5, weekCommunityNoteCount: 0 }),
			row({ entryId: 'b', postGroupId: 'g-b', rank: 2, weekCommunityNoteCount: 0 }),
			row({ entryId: 'c', postGroupId: 'g-c', rank: 8, weekCommunityNoteCount: 2 }),
			row({ entryId: 'd', postGroupId: 'g-d', rank: 1, weekCommunityNoteCount: 4 })
		];
		const ranked = rankSubmitCommunityChartRows(rows, new Set(), 'top');
		expect(ranked.map((r) => r.entryId)).toEqual(['b', 'a', 'd', 'c']);
	});

	it('prefers rows with notes when preferRowsWithNotes is set', () => {
		const rows = [
			row({
				entryId: 'a',
				postGroupId: 'g-a',
				rank: 1,
				weekCommunityNoteCount: 0
			}),
			row({
				entryId: 'b',
				postGroupId: 'g-b',
				rank: 2,
				weekCommunityNoteCount: 4
			}),
			row({
				entryId: 'c',
				postGroupId: 'g-c',
				rank: 3,
				weekCommunityNoteCount: 1
			})
		];
		const ranked = rankSubmitCommunityChartRows(rows, new Set(), 'top', {
			preferRowsWithNotes: true
		});
		expect(ranked.map((r) => r.entryId)).toEqual(['b', 'c', 'a']);
	});

	it('preserves newest groupPublishedAt within each note-priority group for new sort', () => {
		const rows = [
			row({
				entryId: 'old',
				postGroupId: 'g-old',
				groupPublishedAt: '2026-01-01T00:00:00.000Z',
				weekCommunityNoteCount: 0
			}),
			row({
				entryId: 'new',
				postGroupId: 'g-new',
				groupPublishedAt: '2026-02-01T00:00:00.000Z',
				weekCommunityNoteCount: 0
			}),
			row({
				entryId: 'noted',
				postGroupId: 'g-noted',
				groupPublishedAt: '2026-03-01T00:00:00.000Z',
				weekCommunityNoteCount: 2
			})
		];
		const ranked = rankSubmitCommunityChartRows(rows, new Set(), 'new');
		expect(ranked.map((r) => r.entryId)).toEqual(['new', 'old', 'noted']);
	});

	it('excludes each on-chart row for the listing owner when the product has multiple post groups', () => {
		const rows = [
			row({
				entryId: 'owner-entry',
				postGroupId: 'g-first-fb',
				viewerIsOwner: true,
				groupPublishedAt: '2026-03-01T12:00:00.000Z'
			}),
			row({
				entryId: 'owner-entry',
				postGroupId: 'g-second-fb',
				viewerIsOwner: true,
				groupPublishedAt: '2026-03-15T09:00:00.000Z'
			}),
			row({ entryId: 'peer', postGroupId: 'g-peer' })
		];
		const ranked = rankSubmitCommunityChartRows(rows, new Set(), 'new');
		expect(ranked.map((r) => r.postGroupId)).toEqual(['g-peer']);
	});
});