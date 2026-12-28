<script lang="ts">
	import type {
		LaunchShowcaseWorkspaceEntryViewModel,
		LaunchShowcaseWorkspaceSettingsViewModel
	} from '$lib/launch-showcase/launch-showcase.types';

	import { buildSchedulingStatsRadialItem } from '$lib/billing/utils/schedulingStatsRadialItem';

	import ChannelsLinkedUsageSummary from '$lib/ui/components/channels/ChannelsLinkedUsageSummary.svelte';
	import AccountStatsRadialCompact from '$lib/ui/components/home/AccountStatsRadialCompact.svelte';
	import LaunchPostListsUsageSummary from '$lib/ui/components/home/LaunchPostListsUsageSummary.svelte';
	import { cn } from '$lib/ui/helpers/common';

	export type AccountWorkspaceUsageStripMode = 'channels' | 'launchpad' | 'posts';

	type Props = {
		mode: AccountWorkspaceUsageStripMode;
		activeChannelCount?: number;
		connectedChannelCount?: number;
		channelLimit?: number | null;
		channelAtLimit?: boolean;
		launchSettings?: Pick<
			LaunchShowcaseWorkspaceSettingsViewModel,
			'weeklyNewListingsUsed' | 'weeklyNewListingsLimit' | 'chartAutoListIncluded'
		> | null;
		launchEntries?: readonly LaunchShowcaseWorkspaceEntryViewModel[];
		launchLoading?: boolean;
		postsUsedThisMonth?: number;
		allowedPostsPerMonth?: number | null;
		billingHref?: string;
		schedulerUpgradeHref?: string;
		class?: string;
	};

	let {
		mode,
		activeChannelCount = 0,
		connectedChannelCount = 0,
		channelLimit = null,
		channelAtLimit = false,
		launchSettings = null,
		launchEntries = [],
		launchLoading = false,
		postsUsedThisMonth = 0,
		allowedPostsPerMonth = null,
		billingHref = '',
		schedulerUpgradeHref = '',
		class: className = ''
	}: Props = $props();

	const showChannels = $derived(mode === 'channels');
	const showPostLists = $derived(true);
	const showScheduling = $derived(true);

	const schedulingItem = $derived(
		buildSchedulingStatsRadialItem({
			postsUsedThisMonth,
			allowedPostsPerMonth,
			billingHref: billingHref || schedulerUpgradeHref,
			schedulerUpgradeHref
		})
	);

	const schedulingAtLimit = $derived(Boolean(schedulingItem.locked?.title === 'Limit reached'));
</script>

<div
	class={cn(
		'flex min-w-0 flex-wrap items-center gap-x-6 gap-y-4 border-b border-base-300/80 pb-4',
		className
	)}
>
	{#if showChannels}
		<ChannelsLinkedUsageSummary
			{activeChannelCount}
			{connectedChannelCount}
			channelLimit={channelLimit}
			atLimit={channelAtLimit}
			headingId="connected-channels-heading"
		/>
	{/if}

	{#if showPostLists}
		<LaunchPostListsUsageSummary
			settings={launchSettings}
			entries={launchEntries}
			loading={launchLoading}
			headingId={mode === 'launchpad' ? 'launchpad-post-lists-heading' : 'workspace-post-lists-heading'}
		/>
	{/if}

	{#if showScheduling && (schedulerUpgradeHref || billingHref)}
		<AccountStatsRadialCompact
			item={schedulingItem}
			headingId="workspace-scheduling-heading"
			atLimit={schedulingAtLimit}
		/>
	{/if}
</div>