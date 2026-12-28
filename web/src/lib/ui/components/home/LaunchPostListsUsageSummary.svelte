<script lang="ts">
	import type {
		LaunchShowcaseWorkspaceEntryViewModel,
		LaunchShowcaseWorkspaceSettingsViewModel
	} from '$lib/launch-showcase/launch-showcase.types';

	import CircularProgressBar from '$lib/ui/circular-progress-bar/CircularProgressBar.svelte';
	import { ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS } from '$lib/ui/components/home/accountHomeDashboardTab';
	import {
		formatLaunchPostListsUsageSubtitle,
		launchPostListsWeeklyPercentFromAggregate,
		resolveWeeklyPostListsDisplayAggregate
	} from '$lib/launch-showcase/utils/product/launchPostListsUsageSummary';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		settings: Pick<
			LaunchShowcaseWorkspaceSettingsViewModel,
			'weeklyNewListingsUsed' | 'weeklyNewListingsLimit' | 'chartAutoListIncluded'
		> | null;
		entries: readonly LaunchShowcaseWorkspaceEntryViewModel[];
		headingId?: string;
		title?: string;
		loading?: boolean;
	};

	let {
		settings,
		entries,
		headingId = 'launch-post-lists-heading',
		title = 'Post lists this week',
		loading = false
	}: Props = $props();

	const displayAggregate = $derived(resolveWeeklyPostListsDisplayAggregate(settings, entries));

	const usagePercent = $derived(launchPostListsWeeklyPercentFromAggregate(displayAggregate));

	const usageSubtitle = $derived.by(() => {
		if (loading) return 'Loading…';
		return formatLaunchPostListsUsageSubtitle(settings, entries);
	});

	const atWeeklyCap = $derived.by(() => {
		const { used, limit, unlimited } = displayAggregate;
		if (unlimited || limit == null) return false;
		return used >= limit;
	});

	const ringAriaLabel = $derived.by(() => {
		if (!settings) return title;
		const { used, limit, unlimited } = displayAggregate;
		if (unlimited) {
			return `Post lists this week: ${used} added, unlimited plan.`;
		}
		if (limit != null) {
			return `Post lists this week: ${used} of ${limit}, ${usagePercent} percent of combined weekly cap.`;
		}
		return `Post lists this week: ${usageSubtitle}`;
	});
</script>

<div class="flex min-w-0 items-center gap-3">
	<div
		class="relative flex shrink-0 items-center justify-center"
		role="img"
		aria-label={ringAriaLabel}
	>
		<CircularProgressBar value={usagePercent} size={64} strokeWidth={5} glow={false} />
		{#if displayAggregate.unlimited}
			<div class="pointer-events-none absolute inset-0 flex items-center justify-center">
				<span class="text-[9px] font-semibold leading-tight text-primary">∞</span>
			</div>
		{/if}
	</div>
	<div class="min-w-0">
		<h2 id={headingId} class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>{title}</h2>
		<p
			class={cn(
				'text-sm tabular-nums',
				atWeeklyCap ? 'font-medium text-warning' : 'text-base-content/65'
			)}
		>
			{usageSubtitle}
		</p>
	</div>
</div>