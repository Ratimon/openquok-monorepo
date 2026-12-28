import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';
import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import {
	isPaidLaunchSku,
	submitLaunchUiState
} from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';

export type SubmitForReviewConfirmKind =
	| 'use_paid_on_listing'
	| 'unused_paid_will_be_wasted'
	| 'use_bundled_grant';

export function submitForReviewConfirmationKind(
	desiredSku: LaunchShowcaseSku,
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku'> | null | undefined,
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null | undefined
): SubmitForReviewConfirmKind | null {
	const entitledTier = entry?.launchSku ?? 'free';
	if (isPaidLaunchSku(entitledTier) && desiredSku === 'free') {
		return 'unused_paid_will_be_wasted';
	}
	const uiState = submitLaunchUiState(desiredSku, entry, settings);
	if (uiState === 'paid_on_row') {
		return 'use_paid_on_listing';
	}
	if (uiState === 'bundled_grant') {
		return 'use_bundled_grant';
	}
	return null;
}

function tierLabel(sku: 'standard' | 'premium'): string {
	return sku === 'premium' ? 'Premium' : 'Standard';
}

export function submitForReviewConfirmationCopy(
	kind: SubmitForReviewConfirmKind,
	params: {
		desiredSku: LaunchShowcaseSku;
		entitledSku: LaunchShowcaseSku;
	}
): { title: string; description: string; confirmLabel: string } {
	const entitledPaid =
		params.entitledSku === 'standard' || params.entitledSku === 'premium'
			? params.entitledSku
			: null;

	if (kind === 'unused_paid_will_be_wasted' && entitledPaid) {
		return {
			title: `Use your ${tierLabel(entitledPaid)} launch?`,
			description: `This listing already has a paid ${tierLabel(entitledPaid)} launch on file. Submitting with the Free plan selected would not use that purchase. Confirm to submit with ${tierLabel(entitledPaid)} instead.`,
			confirmLabel: `Use ${tierLabel(entitledPaid)} launch`
		};
	}

	if (kind === 'use_paid_on_listing' && entitledPaid) {
		return {
			title: `Submit with ${tierLabel(entitledPaid)} launch?`,
			description: `Your recent payment applied ${tierLabel(entitledPaid)} to this listing. Submit for review will queue the listing using that paid launch tier.`,
			confirmLabel: 'Submit for review'
		};
	}

	const desiredPaid =
		params.desiredSku === 'standard' || params.desiredSku === 'premium' ? params.desiredSku : 'standard';
	return {
		title: `Use your included ${tierLabel(desiredPaid)} launch?`,
		description: `Your subscription includes a ${tierLabel(desiredPaid)} launch for this listing. Submit for review will apply that grant when you continue.`,
		confirmLabel: 'Submit for review'
	};
}