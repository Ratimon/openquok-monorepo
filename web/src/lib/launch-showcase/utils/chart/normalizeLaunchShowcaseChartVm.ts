import type { LaunchShowcaseChartRowViewModel, LaunchShowcaseChartViewModel } from '$lib/launch-showcase/launch-showcase.types';

function normalizeChartRow(raw: LaunchShowcaseChartRowViewModel): LaunchShowcaseChartRowViewModel {
	return {
		...raw,
		listingOrganizationId: raw.listingOrganizationId ?? '',
		communityNotes: Array.isArray(raw.communityNotes) ? raw.communityNotes : [],
		viewerIsOwner: raw.viewerIsOwner === true,
		viewerIsFollowing: raw.viewerIsFollowing === true,
		weekCommunityNoteCount: Number(raw.weekCommunityNoteCount ?? 0)
	};
}

export function normalizeLaunchShowcaseChartViewModel(raw: LaunchShowcaseChartViewModel): LaunchShowcaseChartViewModel {
	const rows = (raw.rows ?? []).map(normalizeChartRow);
	return {
		...raw,
		rows,
		totalCount: Number(raw.totalCount ?? rows.length)
	};
}