import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';

/** Workspace members may permanently delete listings that are not live on the Launchpad. */
export function isLaunchShowcaseEntryDeletable(status: LaunchShowcaseEntryStatus): boolean {
	return status !== 'approved';
}