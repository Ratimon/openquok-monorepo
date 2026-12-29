import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';
import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import { accountLaunchesHref } from '$lib/launch-showcase/utils/submit/freeLaunchSkuGating';
import {
	isPaidLaunchSku,
	submitFlowNeedsLaunchCheckout
} from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';

/** Default paid tier for new launches and resume-after-abandon flows. */
export const DEFAULT_SUBMIT_LAUNCH_SKU: LaunchShowcaseSku = 'standard';

export function isLaunchListingResumable(
	status: LaunchShowcaseWorkspaceEntryViewModel['status']
): boolean {
	return status === 'draft' || status === 'rejected';
}

/**
 * Whether `/submit/new?entryId=` (or `slug=`) may reopen step 4 for an existing listing row.
 * Includes `queued` so owners can change the public slug before approval; draft checkout resume stays on
 * {@link isLaunchListingResumable}.
 */
export function isSubmitWizardEntryResumable(
	status: LaunchShowcaseWorkspaceEntryViewModel['status']
): boolean {
	return status === 'draft' || status === 'rejected' || status === 'queued';
}

/** User still needs Stripe (or bundled grant) before the entry can use Standard/Premium. */
export function listingNeedsLaunchCheckout(
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku' | 'status' | 'targetLaunchSku'>,
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null | undefined,
	desiredSku?: LaunchShowcaseSku
): boolean {
	if (!isLaunchListingResumable(entry.status as LaunchShowcaseWorkspaceEntryViewModel['status'])) {
		return false;
	}
	const targetSku = desiredSku ?? entry.targetLaunchSku ?? DEFAULT_SUBMIT_LAUNCH_SKU;
	if (!isPaidLaunchSku(targetSku)) return false;
	return submitFlowNeedsLaunchCheckout(targetSku, { launchSku: entry.launchSku }, settings);
}

export function accountLaunchCheckoutHref(entryId: string): string {
	return accountLaunchesHref({ entryId });
}

export function submitWizardResumeSearchParams(options: {
	entryId?: string;
	slug?: string;
}): string {
	const params = new URLSearchParams();
	if (options.entryId?.trim()) params.set('entryId', options.entryId.trim());
	else if (options.slug?.trim()) params.set('slug', options.slug.trim());
	return params.toString();
}