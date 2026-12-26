import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';

/** Matches chart SQL: top note requires at least two ratings and positive score. */
export const LAUNCH_SHOWCASE_CHART_TOP_NOTE_MIN_RATINGS = 2;

export type LaunchShowcaseCommunityNoteRateContext = {
	viewerUserId: string | null;
	viewerOwnsListing: boolean;
	viewerWorkspaceOwnsListing: boolean;
};

export type LaunchShowcaseCommunityNoteHeroKind = 'top' | 'latest';

export function qualifiesAsChartTopCommunityNote(note: LaunchShowcaseNoteViewModel): boolean {
	return note.ratingCount >= LAUNCH_SHOWCASE_CHART_TOP_NOTE_MIN_RATINGS && note.score > 0;
}

export function compareNotesByChartTopRanking(
	a: LaunchShowcaseNoteViewModel,
	b: LaunchShowcaseNoteViewModel
): number {
	if (b.score !== a.score) return b.score - a.score;
	if (b.ratingCount !== a.ratingCount) return b.ratingCount - a.ratingCount;
	const byDate = b.createdAt.localeCompare(a.createdAt);
	if (byDate !== 0) return byDate;
	return a.id.localeCompare(b.id);
}

export function compareNotesByNewest(a: LaunchShowcaseNoteViewModel, b: LaunchShowcaseNoteViewModel): number {
	const byDate = b.createdAt.localeCompare(a.createdAt);
	if (byDate !== 0) return byDate;
	return a.id.localeCompare(b.id);
}

export function pickChartTopCommunityNote(
	notes: readonly LaunchShowcaseNoteViewModel[]
): LaunchShowcaseNoteViewModel | null {
	const eligible = notes.filter(qualifiesAsChartTopCommunityNote);
	if (eligible.length === 0) return null;
	return [...eligible].sort(compareNotesByChartTopRanking)[0] ?? null;
}

export function splitCommunityNotesHeroAndFeed(notes: readonly LaunchShowcaseNoteViewModel[]): {
	hero: LaunchShowcaseNoteViewModel | null;
	heroKind: LaunchShowcaseCommunityNoteHeroKind;
	feed: LaunchShowcaseNoteViewModel[];
} {
	if (notes.length === 0) {
		return { hero: null, heroKind: 'latest', feed: [] };
	}

	const chartTop = pickChartTopCommunityNote(notes);
	if (chartTop) {
		const feed = notes.filter((note) => note.id !== chartTop.id).sort(compareNotesByNewest);
		return { hero: chartTop, heroKind: 'top', feed };
	}

	const sorted = [...notes].sort(compareNotesByNewest);
	return {
		hero: sorted[0] ?? null,
		heroKind: 'latest',
		feed: sorted.slice(1)
	};
}

export function launchShowcaseViewerCanRateNote(
	note: LaunchShowcaseNoteViewModel,
	ctx: LaunchShowcaseCommunityNoteRateContext
): boolean {
	return launchShowcaseViewerRateBlockReason(note, ctx) === null;
}

/** User-facing reason rating actions are hidden (null when the viewer may rate). */
export function launchShowcaseViewerRateBlockReason(
	note: LaunchShowcaseNoteViewModel,
	ctx: LaunchShowcaseCommunityNoteRateContext
): string | null {
	if (!ctx.viewerUserId) {
		return 'Sign in to rate community notes.';
	}
	if (note.viewerRating) {
		return 'You already rated this note.';
	}
	if (note.authorUserId === ctx.viewerUserId) {
		return 'You cannot rate your own note.';
	}
	if (ctx.viewerOwnsListing || ctx.viewerWorkspaceOwnsListing) {
		return 'You cannot rate notes on your own organization’s chart posts — pick another launch or switch workspace.';
	}
	return null;
}

export function sortNotesForRatingPriority(
	notes: readonly LaunchShowcaseNoteViewModel[]
): LaunchShowcaseNoteViewModel[] {
	return [...notes].sort((a, b) => {
		const topRank = compareNotesByChartTopRanking(a, b);
		if (topRank !== 0) return topRank;
		return compareNotesByNewest(a, b);
	});
}