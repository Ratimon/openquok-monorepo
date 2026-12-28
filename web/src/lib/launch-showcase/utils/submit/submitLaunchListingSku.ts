import type { LaunchShowcaseCheckoutProduct } from '$lib/billing/constants/config';
import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';
import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

export function isPaidLaunchSku(sku: LaunchShowcaseSku): sku is 'standard' | 'premium' {
	return sku === 'standard' || sku === 'premium';
}

export function checkoutProductForLaunchSku(
	sku: 'standard' | 'premium'
): LaunchShowcaseCheckoutProduct {
	return sku === 'standard' ? 'launch_standard' : 'launch_premium';
}

export function canApplyBundledLaunchGrantForSku(
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null | undefined,
	sku: LaunchShowcaseSku
): boolean {
	if (sku !== 'standard' && sku !== 'premium') return false;
	if (!settings || settings.bundledLaunchGrantConsumed) return false;
	if (settings.schedulerTrialBlocksLaunch) return false;
	return settings.bundledLaunchSku === sku;
}

/**
 * Workspace row for the listing slug in the submit wizard (checkout CTA, tier hints).
 * Prefers a fresh `workspaceEntries` row; ignores another profile’s listing when the slug differs.
 */
export function resolveSubmitWizardListingEntry(params: {
	listingSlug: string;
	lastSavedEntry: LaunchShowcaseWorkspaceEntryViewModel | null | undefined;
	profileEntry: LaunchShowcaseWorkspaceEntryViewModel | null | undefined;
	workspaceEntries: readonly LaunchShowcaseWorkspaceEntryViewModel[];
}): LaunchShowcaseWorkspaceEntryViewModel | null {
	const slug = params.listingSlug.trim();
	if (slug) {
		const fromList = params.workspaceEntries.find((row) => row.slug === slug);
		if (fromList) {
			return fromList;
		}
	}
	const saved = params.lastSavedEntry;
	if (saved && slug && saved.slug === slug) {
		return saved;
	}
	const profileEntry = params.profileEntry;
	if (profileEntry && slug && profileEntry.slug === slug) {
		return profileEntry;
	}
	return null;
}

/** True when queue still needs Stripe (or billing) before the entry can use the selected paid tier. */
export function submitFlowNeedsLaunchCheckout(
	desiredSku: LaunchShowcaseSku,
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku'> | null | undefined,
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null | undefined
): boolean {
	if (!isPaidLaunchSku(desiredSku)) return false;
	const tierOnEntry = entry?.launchSku ?? 'free';
	if (!isPaidLaunchSku(tierOnEntry) || tierOnEntry !== desiredSku) {
		if (canApplyBundledLaunchGrantForSku(settings, desiredSku)) return false;
		return true;
	}
	return false;
}

export type SubmitLaunchUiState = 'free_submit' | 'paid_on_row' | 'bundled_grant' | 'needs_checkout';

/** Single branch tree for step-4 primary button label and hints. */
export function submitLaunchUiState(
	desiredSku: LaunchShowcaseSku,
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku'> | null | undefined,
	settings: LaunchShowcaseWorkspaceSettingsViewModel | null | undefined
): SubmitLaunchUiState {
	const entitledTier = entry?.launchSku ?? 'free';
	if (isPaidLaunchSku(entitledTier) && entitledTier === desiredSku) {
		return 'paid_on_row';
	}
	if (isPaidLaunchSku(desiredSku) && canApplyBundledLaunchGrantForSku(settings, desiredSku)) {
		return 'bundled_grant';
	}
	if (submitFlowNeedsLaunchCheckout(desiredSku, entry, settings)) {
		return 'needs_checkout';
	}
	return 'free_submit';
}