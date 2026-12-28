import type { LaunchShowcaseNoteAuthorViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';

/** Display label for a community note author (name and/or @username). */
export function launchShowcaseCommunityNoteAuthorLabel(
	author: LaunchShowcaseNoteAuthorViewModel | null | undefined
): string {
	if (!author) return 'Member';
	const name = author.fullName?.trim();
	const username = author.username?.trim();
	if (name && username) return `${name} (@${username})`;
	if (username) return `@${username}`;
	if (name) return name;
	return 'Member';
}

/** Full “Posted by …” line for note cards. */
export function launchShowcaseCommunityNotePostedByLine(
	author: LaunchShowcaseNoteAuthorViewModel | null | undefined
): string {
	return `Posted by ${launchShowcaseCommunityNoteAuthorLabel(author)}`;
}