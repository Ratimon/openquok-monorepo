import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';
import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import {
	canApplyBundledLaunchGrantForSku,
	isPaidLaunchSku,
	submitFlowNeedsLaunchCheckout
} from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';

/** Primary footer action on steps 1–4 of `/submit/new`. */
export const SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL = 'Save Draft';

export const SUBMIT_WIZARD_SAVE_DRAFT_CHECKPOINT_TOAST =
	'Draft saved on this device. Finish the business profile step to save your listing to your workspace.';

/** Shown under the stepper on steps 1–3 after auto-checkpoint on Next. */
export const SUBMIT_WIZARD_BROWSER_PROGRESS_HINT =
	'Clicking Next saves your progress in this browser (same device and tab). Use Save Draft to save early steps explicitly, or finish step 4 to store the listing in your workspace.';

/** Shown on step 4 when no workspace listing exists yet. */
export const SUBMIT_WIZARD_WORKSPACE_DRAFT_HINT =
	'Save Draft on this step writes the listing to your workspace so you can resume from Account → Products.';

export function submitLaunchPrimaryActionLabel(
	desiredSku: LaunchShowcaseSku,
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku'> | null | undefined,
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null | undefined
): string {
	if (submitFlowNeedsLaunchCheckout(desiredSku, entry ?? { launchSku: 'free' }, settings)) {
		return 'Continue to checkout';
	}
	return 'Submit for review';
}

export function submitLaunchStep4ListingActionHint(
	desiredSku: LaunchShowcaseSku,
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku'> | null | undefined,
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null | undefined
): string {
	const entitledTier = entry?.launchSku ?? 'free';
	if (isPaidLaunchSku(entitledTier)) {
		return `${entitledTier === 'premium' ? 'Premium' : 'Standard'} launch is active on this listing (paid). Submit for review when the community step is complete.`;
	}
	if (
		isPaidLaunchSku(desiredSku) &&
		canApplyBundledLaunchGrantForSku(settings, desiredSku)
	) {
		return `Your subscription includes a ${desiredSku} launch for this listing — no separate checkout. Save a draft or submit for review when ready.`;
	}
	if (submitFlowNeedsLaunchCheckout(desiredSku, entry ?? { launchSku: 'free' }, settings)) {
		return `You selected ${desiredSku === 'premium' ? 'Premium' : desiredSku === 'standard' ? 'Standard' : 'a paid'} launch — checkout is required before review. The listing tier stays Free until payment succeeds. ${SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL} keeps your progress if you pay later.`;
	}
	return 'Choose a listing slug, then save a draft or submit for review when the community step is complete.';
}