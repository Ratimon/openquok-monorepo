import type { AccountStatsRadialItem } from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';
import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/launch-showcase.types';

import { bucketWorkspacePaidLaunchListings } from '$lib/launch-showcase/utils/product/workspacePaidLaunchListings';

function usagePercent(current: number, allowed: number | null): number {
	if (allowed == null || allowed < 1) return 0;
	return Math.min(Math.round((current / allowed) * 100), 100);
}

function paidLaunchesUsageLabel(
	buckets: ReturnType<typeof bucketWorkspacePaidLaunchListings>
): string {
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
	const onChart = settings.onChartPostGroups;
	const primarySlug = settings.primaryListingSlug?.trim() ?? null;

	const weeklyCap = weeklyUnlimited ? null : weeklyLimit;
	const weeklyUsageLabel =
		weeklyCap != null
			? `${weeklyUsed} of ${weeklyCap} used this week`
			: `${weeklyUsed} added this week`;

	const onChartUsageLabel = primarySlug
		? `Showcased posts on the leaderboard for ${primarySlug}`
		: 'No primary listing yet';

	return [
		{
			name: 'Credits',
			capacity: 0,
			centerLabel: String(creditsBalance),
			usageLabel: 'Extra scheduling over monthly cap and Launchpad listing'
		},
		{
			name: 'Post lists this week',
			capacity: weeklyCap != null ? usagePercent(weeklyUsed, weeklyCap) : 0,
			centerLabel: weeklyUnlimited ? 'Unlimited' : undefined,
			usageLabel: weeklyUsageLabel
		},
		{
			name: 'On leaderboard',
			capacity: 0,
			centerLabel: String(onChart),
			usageLabel: onChartUsageLabel
		},
		{
			name: 'Paid launches',
			capacity: 0,
			centerLabel: String(paidLaunchCount),
			usageLabel: paidLaunchesUsageLabel(paidBuckets)
		}
	];
}