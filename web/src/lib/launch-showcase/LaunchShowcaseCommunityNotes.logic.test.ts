import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';
import {
	launchShowcaseViewerCanRateNote,
	launchShowcaseViewerRateBlockReason,
	pickChartTopCommunityNote,
	qualifiesAsChartTopCommunityNote,
	sortNotesForRatingPriority,
	splitCommunityNotesHeroAndFeed
} from '$lib/launch-showcase/LaunchShowcaseCommunityNotes.logic';

function note(
	id: string,
	overrides: Partial<LaunchShowcaseNoteViewModel> = {}
): LaunchShowcaseNoteViewModel {
	return {
		id,
		promptKey: 'why_working',
		questionText: 'Why is this working?',
		body: `Community note body for ${id} with enough characters.`,
		authorUserId: `author-${id}`,
		authorProductProfileId: null,
		createdAt: '2026-01-01T12:00:00.000Z',
		score: 0,
		ratingCount: 0,
		viewerRating: null,
		...overrides
	};
}

describe('LaunchShowcaseCommunityNotes.logic', () => {
	it('qualifies chart top notes only with two ratings and positive score', () => {
		expect(qualifiesAsChartTopCommunityNote(note('a', { ratingCount: 2, score: 1 }))).toBe(true);
		expect(qualifiesAsChartTopCommunityNote(note('b', { ratingCount: 1, score: 5 }))).toBe(false);
	});

	it('picks highest chart-ranked eligible note', () => {
		const winner = pickChartTopCommunityNote([
			note('low', { ratingCount: 2, score: 1, createdAt: '2026-01-02T00:00:00.000Z' }),
			note('high', { ratingCount: 3, score: 2, createdAt: '2026-01-01T00:00:00.000Z' })
		]);
		expect(winner?.id).toBe('high');
	});

	it('splits hero and feed for chart top', () => {
		const top = note('top', { ratingCount: 2, score: 2, createdAt: '2026-01-01T00:00:00.000Z' });
		const older = note('older', { createdAt: '2026-01-03T00:00:00.000Z' });
		const split = splitCommunityNotesHeroAndFeed([older, top]);
		expect(split.hero?.id).toBe('top');
		expect(split.heroKind).toBe('top');
		expect(split.feed.map((n) => n.id)).toEqual(['older']);
	});

	it('falls back to latest hero', () => {
		const newer = note('new', { createdAt: '2026-01-05T00:00:00.000Z' });
		const older = note('old', { createdAt: '2026-01-01T00:00:00.000Z' });
		const split = splitCommunityNotesHeroAndFeed([older, newer]);
		expect(split.hero?.id).toBe('new');
		expect(split.heroKind).toBe('latest');
	});

	it('explains why the viewer cannot rate their own note', () => {
		const own = note('x', { authorUserId: 'viewer-1' });
		expect(
			launchShowcaseViewerRateBlockReason(own, {
				viewerUserId: 'viewer-1',
				viewerOwnsListing: false,
				viewerWorkspaceOwnsListing: false
			})
		).toMatch(/cannot rate your own note/i);
		expect(
			launchShowcaseViewerCanRateNote(own, {
				viewerUserId: 'viewer-1',
				viewerOwnsListing: false,
				viewerWorkspaceOwnsListing: false
			})
		).toBe(false);
	});

	it('blocks rating when viewer already rated', () => {
		const rated = { ...note('author'), viewerRating: 'helpful' as const };
		expect(
			launchShowcaseViewerCanRateNote(rated, {
				viewerUserId: 'viewer',
				viewerOwnsListing: false,
				viewerWorkspaceOwnsListing: false
			})
		).toBe(false);
	});

	it('sorts rating priority by score then recency', () => {
		const sorted = sortNotesForRatingPriority([
			note('new-low', { score: 0, createdAt: '2026-01-09T00:00:00.000Z' }),
			note('rated', { score: 2, ratingCount: 2, createdAt: '2026-01-01T00:00:00.000Z' })
		]);
		expect(sorted[0]?.id).toBe('rated');
	});
});