import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

export type WorkspacePaidLaunchBuckets = {
	standard: LaunchShowcaseWorkspaceEntryViewModel[];
	premium: LaunchShowcaseWorkspaceEntryViewModel[];
	/** Entitled tier still `free` but maker selected a paid plan (checkout pending). */
	pendingPaidCheckout: LaunchShowcaseWorkspaceEntryViewModel[];
};

export function bucketWorkspacePaidLaunchListings(
	entries: readonly LaunchShowcaseWorkspaceEntryViewModel[]
): WorkspacePaidLaunchBuckets {
	const standard: LaunchShowcaseWorkspaceEntryViewModel[] = [];
	const premium: LaunchShowcaseWorkspaceEntryViewModel[] = [];
	const pendingPaidCheckout: LaunchShowcaseWorkspaceEntryViewModel[] = [];

	for (const entry of entries) {
		if (entry.launchSku === 'standard') {
			standard.push(entry);
			continue;
		}
		if (entry.launchSku === 'premium') {
			premium.push(entry);
			continue;
		}
		const target = entry.targetLaunchSku ?? 'free';
		if (target === 'standard' || target === 'premium') {
			pendingPaidCheckout.push(entry);
		}
	}

	return { standard, premium, pendingPaidCheckout };
}

export function formatPaidLaunchListingChip(entry: LaunchShowcaseWorkspaceEntryViewModel): string {
	const label = entry.productName?.trim() || entry.slug;
	return `${label} (${entry.slug})`;
}

/** Radial card subtitle and other compact paid-launch summaries. */
export function paidLaunchListingsUsageSummary(buckets: WorkspacePaidLaunchBuckets): string {
	const parts: string[] = [];
	if (buckets.standard.length > 0) {
		parts.push(
			`${buckets.standard.length} Standard on ${buckets.standard.map((e) => e.slug).join(', ')}`
		);
	}
	if (buckets.premium.length > 0) {
		parts.push(
			`${buckets.premium.length} Premium on ${buckets.premium.map((e) => e.slug).join(', ')}`
		);
	}
	if (buckets.pendingPaidCheckout.length > 0) {
		parts.push(
			`${buckets.pendingPaidCheckout.length} awaiting checkout (${buckets.pendingPaidCheckout.map((e) => e.slug).join(', ')})`
		);
	}
	if (parts.length === 0) {
		return 'Buy Standard or Premium on a listing from Launch billing';
	}
	return parts.join(' · ');
}

export function formatPaidLaunchTierListingDetail(
	entries: readonly LaunchShowcaseWorkspaceEntryViewModel[]
): string {
	return entries.map((e) => formatPaidLaunchListingChip(e)).join('; ');
}