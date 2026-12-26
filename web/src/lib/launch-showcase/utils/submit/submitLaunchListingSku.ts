import type { LaunchShowcaseCheckoutProduct } from '$lib/billing/constants/config';
import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';
import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

/** SKU sent to workspace upsert — paid tiers apply only after Stripe checkout on the entry. */
export function launchSkuForWorkspaceUpsert(
	desiredSku: LaunchShowcaseSku,
	existingEntry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku'> | null | undefined
): LaunchShowcaseSku {
	if (desiredSku === 'standard' || desiredSku === 'premium') {
		if (existingEntry?.launchSku === desiredSku) {
			return desiredSku;
		}
		if (
			existingEntry?.launchSku === 'standard' ||
			existingEntry?.launchSku === 'premium'
		) {
			return existingEntry.launchSku;
		}
		return 'free';
	}
	return 'free';
}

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

/** Slug + tier fields used to decide checkout vs submit CTAs on step 4. */
export type LaunchEntryCheckoutContext = Pick<
	LaunchShowcaseWorkspaceEntryViewModel,
	'slug' | 'launchSku'
>;

/**
 * Which workspace row (if any) should drive the checkout CTA for the slug in the wizard.
 * Ignores another profile listing when the user is editing a different slug (unsaved rename or new slug).
 */
export function workspaceEntryForLaunchCheckoutCta(params: {
	listingSlug: string;
	lastSavedEntry: LaunchEntryCheckoutContext | null | undefined;
	profileEntry: LaunchEntryCheckoutContext | null | undefined;
	/** Fresh workspace list — preferred over stale `lastSavedEntry` snapshots. */
	workspaceEntries?: readonly LaunchEntryCheckoutContext[];
}): LaunchEntryCheckoutContext | null {
	const slug = params.listingSlug.trim();
	if (slug) {
		const fromList = params.workspaceEntries?.find((row) => row.slug === slug);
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