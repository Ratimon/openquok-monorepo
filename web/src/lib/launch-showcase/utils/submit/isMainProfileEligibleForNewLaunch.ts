import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

/**
 * Whether a main business profile may be chosen on `/submit/new` to open or resume
 * a **new product page** (one `/products/{slug}` per profile).
 *
 * Queued, approved, and unpublished listings are managed from Account → Products instead.
 */
export function isMainProfileEligibleForNewLaunch(
	entry: LaunchShowcaseWorkspaceEntryViewModel | undefined
): boolean {
	if (!entry) return true;
	return entry.status === 'draft' || entry.status === 'rejected';
}