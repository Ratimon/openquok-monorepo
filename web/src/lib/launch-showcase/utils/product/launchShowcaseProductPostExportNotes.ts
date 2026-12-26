import type { PublicLaunchProductPostGroupCommunityBindingViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';
import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';

type PostGroup = LaunchShowcaseProductPageViewModel['postGroups'][number];

export function communityNotesForLaunchShowcaseProductPostExport(
	group: Pick<PostGroup, 'communityNotes'>,
	communityBinding: PublicLaunchProductPostGroupCommunityBindingViewModel | null
): LaunchShowcaseNoteViewModel[] {
	if (!communityBinding?.panelVm || communityBinding.panelVm.notesEmpty) {
		return group.communityNotes;
	}

	const { hero, feed } = communityBinding.panelVm;
	const merged: LaunchShowcaseNoteViewModel[] = [];
	const seen = new Set<string>();
	for (const note of hero ? [hero, ...feed] : feed) {
		if (seen.has(note.id)) continue;
		seen.add(note.id);
		merged.push(note);
	}
	return merged;
}