<script lang="ts">
	import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

	import TestimonialCard from '$lib/ui/templates/testimonials/TestimonialCard.svelte';

	type Props = {
		itemsVm: readonly PublicTestimonialItemViewModel[];
		class?: string;
	};

	let { itemsVm, class: className = '' }: Props = $props();
</script>

<div
	class="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5 {className}"
	aria-label="All customer reviews"
>
	{#each itemsVm as itemVm (itemVm.id)}
		<TestimonialCard {itemVm} variant="compact" />
	{/each}
</div>