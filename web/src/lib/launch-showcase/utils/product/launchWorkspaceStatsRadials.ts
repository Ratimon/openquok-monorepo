import type { AccountStatsRadialItem } from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';
import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/launch-showcase.types';

import {
	bucketWorkspacePaidLaunchListings,
	paidLaunchListingsUsageSummary
} from '$lib/launch-showcase/utils/product/workspacePaidLaunchListings';

function usagePercent(current: number, allowed: number | null): number {
	if (allowed == null || allowed < 1) return 0;
	return Math.min(Math.round((current / allowed) * 100), 100);
}

export function buildLaunchWorkspaceStatsRadialItems(
	settings: LaunchShowcaseWorkspaceSettingsViewModel,
	entries: readonly LaunchShowcaseWorkspaceEntryViewModel[]
): AccountStatsRadialItem[] {
	const paidBuckets = bucketWorkspacePaidLaunchListings(entries);
	const paidLaunchCount = paidBuckets.standard.length + paidBuckets.premium.length;

	const creditsBalance = settings.creditBalance;
	const weeklyUsed = settings.weeklyNewListingsUsed;
	const weeklyLimit = settings.weeklyNewListingsLimit;
	const weeklyUnlimited = weeklyLimit == null && settings.chartAutoListIncluded;
	const weeklyCap = weeklyUnlimited ? null : weeklyLimit;
	const weeklyUsageLabel =
		weeklyCap != null
			? `${weeklyUsed} of ${weeklyCap} used this week`
			: `${weeklyUsed} added this week`;

	return [
		{
			name: 'Credits',
			capacity: 0,
			centerLabel: String(creditsBalance),
			usageLabel: 'Extra scheduling over monthly cap'
		},
		{
			name: 'Post lists this week',
			capacity: weeklyCap != null ? usagePercent(weeklyUsed, weeklyCap) : 0,
			centerLabel: weeklyUnlimited ? 'Unlimited' : undefined,
			usageLabel: weeklyUsageLabel
		},
		{
			name: 'Paid launches',
			capacity: 0,
			centerLabel: String(paidLaunchCount),
			usageLabel: paidLaunchListingsUsageSummary(paidBuckets)
		}
	];
}