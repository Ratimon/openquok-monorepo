<script lang="ts">
	import {
		SOCIAL_CHART_PLATFORM_OPTIONS,
		SOCIAL_CHART_TAB_OPTIONS,
		SOCIAL_CHART_WINDOW_OPTIONS
	} from '$lib/launch-showcase/constants/socialChartPlatforms';
	import type { SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		filters: SocialChartHubFilters;
		showTabs?: boolean;
		onchange: (filters: SocialChartHubFilters) => void;
		class?: string;
	};

	let { filters, showTabs = false, onchange, class: className = '' }: Props = $props();
</script>

<div class={cn('flex flex-col gap-3', className)}>
	<div class="flex flex-wrap items-center gap-2">
		<span class="text-xs font-semibold uppercase tracking-wide text-base-content/55">Platform</span>
		<div class="flex flex-wrap gap-1.5" role="group" aria-label="Platform filter">
			{#each SOCIAL_CHART_PLATFORM_OPTIONS as option (option.id)}
				<button
					type="button"
					class="btn btn-xs sm:btn-sm {filters.platform === option.id ? 'btn-primary' : 'btn-ghost'}"
					aria-pressed={filters.platform === option.id}
					onclick={() => onchange({ ...filters, platform: option.id })}
				>
					{option.label}
				</button>
			{/each}
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-2">
		<span class="text-xs font-semibold uppercase tracking-wide text-base-content/55">Time</span>
		<div class="flex flex-wrap gap-1.5" role="group" aria-label="Ranking time range">
			{#each SOCIAL_CHART_WINDOW_OPTIONS as option (option.days)}
				<button
					type="button"
					class="btn btn-xs sm:btn-sm {filters.windowDays === option.days ? 'btn-primary' : 'btn-ghost'}"
					aria-pressed={filters.windowDays === option.days}
					onclick={() => onchange({ ...filters, windowDays: option.days })}
				>
					{option.label}
				</button>
			{/each}
		</div>
	</div>

	{#if showTabs}
		<div class="flex flex-wrap items-center gap-2 border-t border-base-300/60 pt-3">
			<span class="text-xs font-semibold uppercase tracking-wide text-base-content/55">Tab</span>
			<div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Chart tabs">
				{#each SOCIAL_CHART_TAB_OPTIONS as tab (tab.id)}
					<button
						type="button"
						role="tab"
						class="btn btn-xs sm:btn-sm {filters.tab === tab.id ? 'btn-primary' : 'btn-ghost'}"
						aria-selected={filters.tab === tab.id}
						onclick={() => onchange({ ...filters, tab: tab.id as SocialChartHubFilters['tab'] })}
					>
						{tab.label}
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>