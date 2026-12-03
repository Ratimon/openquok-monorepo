<script lang="ts">
	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';

	type Props = {
		rating: number;
		maxRating?: number;
		/** When set with `reviewCount`, shows "5.0 · 3 reviews" beside the stars. */
		showAggregateLine?: boolean;
		reviewCount?: number;
		class?: string;
		iconClass?: string;
	};

	let {
		rating,
		maxRating = 5,
		showAggregateLine = false,
		reviewCount,
		class: className = '',
		iconClass = 'text-warning'
	}: Props = $props();

	const filledStars = $derived(Math.min(maxRating, Math.max(0, Math.round(rating))));
</script>

<div class="flex flex-wrap items-center gap-2 {className}">
	<div
		class="flex items-center gap-0.5"
		role="img"
		aria-label="{rating} out of {maxRating} stars"
	>
		{#each Array.from({ length: maxRating }, (_, index) => index + 1) as star (star)}
			<AbstractIcon
				name={icons.Star.name}
				width="16"
				height="16"
				class={star <= filledStars ? iconClass : 'text-base-content/25'}
				aria-hidden="true"
			/>
		{/each}
	</div>
	{#if showAggregateLine && reviewCount != null && reviewCount > 0}
		<p class="text-sm font-medium text-base-content/70">
			{rating.toFixed(1)} · {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
		</p>
	{/if}
</div>