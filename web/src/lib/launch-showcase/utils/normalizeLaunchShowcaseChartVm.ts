import type { LaunchShowcaseChartRowVm, LaunchShowcaseChartVm } from '$lib/launch-showcase/launch-showcase.types';

function normalizeChartRow(raw: LaunchShowcaseChartRowVm): LaunchShowcaseChartRowVm {
	return {
		...raw,
		listingOrganizationId: raw.listingOrganizationId ?? '',
		communityNotes: Array.isArray(raw.communityNotes) ? raw.communityNotes : [],
		viewerIsOwner: raw.viewerIsOwner === true,
		viewerIsFollowing: raw.viewerIsFollowing === true,
		weekCommunityNoteCount: Number(raw.weekCommunityNoteCount ?? 0)
	};
}

export function normalizeLaunchShowcaseChartVm(raw: LaunchShowcaseChartVm): LaunchShowcaseChartVm {
	const rows = (raw.rows ?? []).map(normalizeChartRow);
	return {
		...raw,
		rows,
		totalCount: Number(raw.totalCount ?? rows.length)
	};
}