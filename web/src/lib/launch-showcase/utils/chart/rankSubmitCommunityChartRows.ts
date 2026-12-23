import type { LaunchShowcaseChartRowViewModel } from '$lib/launch-showcase/launch-showcase.types';

export type SubmitCommunityChartSort = 'top' | 'new';

function compareChartOrder(
	a: LaunchShowcaseChartRowViewModel,
	b: LaunchShowcaseChartRowViewModel,
	sort: SubmitCommunityChartSort
): number {
	if (sort === 'top') {
		return a.rank - b.rank;
	}
	return b.groupPublishedAt.localeCompare(a.groupPublishedAt);
}

function compareSubmitCommunityPriority(
	a: LaunchShowcaseChartRowViewModel,
	b: LaunchShowcaseChartRowViewModel,
	sort: SubmitCommunityChartSort
): number {
	const aNeedsNote = a.weekCommunityNoteCount === 0 ? 0 : 1;
	const bNeedsNote = b.weekCommunityNoteCount === 0 ? 0 : 1;
	if (aNeedsNote !== bNeedsNote) {
		return aNeedsNote - bNeedsNote;
	}
	return compareChartOrder(a, b, sort);
}

function isOwnSubmitCommunityRow(
	row: LaunchShowcaseChartRowViewModel,
	ownEntryIds: ReadonlySet<string>
): boolean {
	return row.viewerIsOwner || ownEntryIds.has(row.entryId);
}

/** Rank chart rows for the submit wizard community step (excludes own listings). */
export function rankSubmitCommunityChartRows(
	rows: LaunchShowcaseChartRowViewModel[],
	ownEntryIds: ReadonlySet<string>,
	sort: SubmitCommunityChartSort
): LaunchShowcaseChartRowViewModel[] {
	const eligible = rows.filter((row) => !isOwnSubmitCommunityRow(row, ownEntryIds));
	return [...eligible].sort((a, b) => compareSubmitCommunityPriority(a, b, sort));
}

/** First `n` rows from an already-ranked list (default top 5 for the step accordion). */
export function takeTopSubmitCommunityRows(
	rows: LaunchShowcaseChartRowViewModel[],
	n = 5
): LaunchShowcaseChartRowViewModel[] {
	return rows.slice(0, Math.max(0, n));
}