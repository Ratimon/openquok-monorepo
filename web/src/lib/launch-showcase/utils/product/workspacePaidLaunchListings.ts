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