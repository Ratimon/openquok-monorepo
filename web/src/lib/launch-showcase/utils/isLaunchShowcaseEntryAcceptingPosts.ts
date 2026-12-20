import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';

const LAUNCH_SHOWCASE_ENTRY_STATUSES_ACCEPTING_POSTS: LaunchShowcaseEntryStatus[] = [
	'draft',
	'queued',
	'rejected',
	'approved'
];

export function isLaunchShowcaseEntryAcceptingPosts(
	status: LaunchShowcaseEntryStatus
): boolean {
	return LAUNCH_SHOWCASE_ENTRY_STATUSES_ACCEPTING_POSTS.includes(status);
}