<script lang="ts">
	import type { LaunchProductsHubFilters } from '$lib/launch-showcase/launch-showcase.types';
	import { buildLaunchProductsHubActiveFilterChips } from '$lib/launch-showcase/utils/hub/buildLaunchProductsHubActiveFilterChips';

	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		filtersVm: LaunchProductsHubFilters;
		filteredCount: number;
		onClearFilter: (clear: Partial<LaunchProductsHubFilters>) => void;
		class?: string;
	};

	let { filtersVm, filteredCount, onClearFilter, class: className = '' }: Props = $props();

	const activeChips = $derived(buildLaunchProductsHubActiveFilterChips(filtersVm));
</script>

<div
	class={cn(
		'rounded-xl border border-primary/25 bg-primary/5 p-3.5 shadow-sm shadow-primary/5',
		className
	)}
>
	<div class="min-w-0 space-y-2">
		<p class="text-sm leading-relaxed text-base-content/75">
			<span class="font-semibold text-base-content">{filteredCount.toLocaleString()}</span>
			{filteredCount === 1 ? 'product' : 'products'}
			{#if activeChips.length > 0}
				<span class="text-base-content/55"> where </span>
			{/if}
			{#each activeChips as chip, index (chip.id)}
				{#if index > 0}
					<span class="text-base-content/55"> and </span>
				{/if}
				<span class="font-medium text-base-content">{chip.phrase}</span>
				<button
					type="button"
					class="ms-1 text-xs font-semibold text-error hover:underline"
					onclick={() => onClearFilter(chip.clear)}
				>
					clear ×
				</button>
			{/each}
		</p>
		{#if activeChips.length === 0}
			<p class="text-xs text-base-content/50">
				Each row shows profile name, tagline, and tags. Use the sidebar or search to narrow the list.
			</p>
		{/if}
	</div>
</div>