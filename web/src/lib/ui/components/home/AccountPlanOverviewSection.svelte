<script lang="ts">
	import { UNLIMITED_POSTS_PER_MONTH } from 'openquok-common';

	import { formatBytes } from '$lib/medias';
	import { resolveChannelLimit } from '$lib/ui/components/channels/channelCapContext';

	import AccountStatsRadialGrid, {
		type AccountStatsRadialItem
	} from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';

	type Props = {
		planLabel: string;
		billingHref: string;
		schedulerUpgradeHref: string;
		ownedWorkspaceCount: number;
		allowedWorkspaceCount: number | null;
		connectedChannelCount: number;
		activeChannelCount: number;
		allowedChannelCount: number | null;
		teamMemberCount: number;
		allowedTeamMemberCount: number | null;
		storageUsedBytes: number;
		storageTotalBytes: number;
		postsUsedThisMonth: number;
		allowedPostsPerMonth: number | null;
	};

	let {
		planLabel,
		billingHref,
		schedulerUpgradeHref,
		ownedWorkspaceCount,
		allowedWorkspaceCount,
		connectedChannelCount,
		activeChannelCount,
		allowedChannelCount,
		teamMemberCount,
		allowedTeamMemberCount,
		storageUsedBytes,
		storageTotalBytes,
		postsUsedThisMonth,
		allowedPostsPerMonth
	}: Props = $props();

	function usagePercent(current: number, allowed: number | null): number {
		if (allowed == null || allowed < 1) return 0;
		return Math.min(Math.round((current / allowed) * 100), 100);
	}

	function countUsageLabel(current: number, allowed: number | null): string {
		if (allowed == null || allowed < 1) return `${current} used`;
		return `${current} of ${allowed} used`;
	}

	const channelLimit = $derived(resolveChannelLimit(allowedChannelCount));

	const channelUsageLabel = $derived.by(() => {
		if (channelLimit == null) return countUsageLabel(connectedChannelCount, null);
		return `${activeChannelCount} active · ${connectedChannelCount} connected of ${channelLimit}`;
	});

	const schedulingUnlimited = $derived.by(() => {
		const cap = allowedPostsPerMonth;
		return cap == null || cap >= UNLIMITED_POSTS_PER_MONTH;
	});

	const postsPerMonthLimit = $derived.by((): number | null => {
		if (schedulingUnlimited) return null;
		return allowedPostsPerMonth ?? 0;
	});

	const schedulingUsageLabel = $derived.by(() => {
		if (schedulingUnlimited) {
			return `${postsUsedThisMonth} scheduled this month`;
		}
		return countUsageLabel(postsUsedThisMonth, postsPerMonthLimit);
	});

	const schedulingNotIncluded = $derived.by(
		() => !schedulingUnlimited && (allowedPostsPerMonth ?? 0) < 1
	);

	const stats = $derived.by((): AccountStatsRadialItem[] => [
		{
			name: 'Workspaces',
			capacity: usagePercent(ownedWorkspaceCount, allowedWorkspaceCount),
			usageLabel: countUsageLabel(ownedWorkspaceCount, allowedWorkspaceCount)
		},
		{
			name: 'Channels',
			capacity: usagePercent(activeChannelCount, channelLimit),
			usageLabel: channelUsageLabel
		},
		{
			name: 'Team members',
			capacity: usagePercent(teamMemberCount, allowedTeamMemberCount),
			usageLabel: countUsageLabel(teamMemberCount, allowedTeamMemberCount)
		},
		{
			name: 'Storage',
			capacity: usagePercent(storageUsedBytes, storageTotalBytes > 0 ? storageTotalBytes : null),
			usageLabel:
				storageTotalBytes > 0
					? `${formatBytes(storageUsedBytes)} of ${formatBytes(storageTotalBytes)} used`
					: `${formatBytes(storageUsedBytes)} used`
		},
		schedulingNotIncluded
			? {
					name: 'Scheduling',
					capacity: 0,
					usageLabel: 'Social scheduler not on Free',
					locked: {
						title: 'Not included',
						description: 'Upgrade for calendar scheduling. Use Launchpad & credits for post lists on Free.',
						href: schedulerUpgradeHref,
						modalTitle: 'Upgrade for calendar scheduling',
						modalDescription:
							'Social scheduling is not included on the Free plan. Subscribe or start a trial to use the calendar and publish queue. Launchpad post lists stay under Launchpad & credits on Free.'
					}
				}
			: {
					name: 'Scheduling',
					capacity: schedulingUnlimited ? 0 : usagePercent(postsUsedThisMonth, postsPerMonthLimit),
					centerLabel: schedulingUnlimited ? 'Unlimited' : undefined,
					usageLabel: schedulingUsageLabel
				}
	]);
</script>

<section class="mt-6" aria-labelledby="plan-overview-heading">
	<h2
		id="plan-overview-heading"
		class="text-balance text-lg font-semibold text-base-content sm:text-xl"
	>
		Plan overview
	</h2>
	<p class="text-pretty mt-1 text-sm leading-6 text-base-content/65">
		You are currently on the <span class="font-medium text-base-content">{planLabel}</span> plan.
		<a href={billingHref} class="link link-primary font-medium">View other plans</a>.
		{#if schedulingNotIncluded}
			Launchpad post lists are managed under Launchpad & credits below.
		{:else}
			Over plan limit? Each extra scheduled post uses one launch credit.
		{/if}
	</p>

	<AccountStatsRadialGrid
		class="mt-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
		items={stats}
	/>
</section>
