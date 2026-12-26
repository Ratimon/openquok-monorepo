import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/launch-showcase.types';

import {
	ACCOUNT_BILLING_TAB_LAUNCH,
	accountBillingTabHref
} from '$lib/billing/constants/accountBillingTabs';

export const FREE_LAUNCH_LIMIT_ERROR_CODE = 'FREE_LAUNCH_LIMIT_REACHED';
export const FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE = 'FREE_WEEKLY_LAUNCH_LIMIT_REACHED';
export const LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE = 'LAUNCH_BLOCKED_DURING_TRIAL';
export const LAUNCH_CHECKOUT_REQUIRED_ERROR_CODE = 'LAUNCH_CHECKOUT_REQUIRED';

/** Billing hub launch tab for one-time launch checkout and upgrade CTAs. */
export function accountLaunchesHref(options?: { entryId?: string }): string {
	return accountBillingTabHref(ACCOUNT_BILLING_TAB_LAUNCH, {
		query: options?.entryId ? { entryId: options.entryId } : undefined
	});
}

/**
 * Whether the submit wizard may offer the free launch SKU for the current draft entry.
 * Re-editing the listing that already holds the workspace free slot stays allowed.
 */
export function isFreeLaunchSkuSelectable(
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null,
	entry: LaunchShowcaseWorkspaceEntryViewModel | null | undefined
): boolean {
	if (!settings || settings.freeLaunchAvailable) return true;
	return entry?.launchSku === 'free';
}