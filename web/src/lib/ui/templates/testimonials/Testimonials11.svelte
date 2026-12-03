<script lang="ts">
	import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

	import Testimonial1Small from '$lib/ui/templates/testimonials/Testimonial1Small.svelte';

	type Props = {
		itemsVm: readonly PublicTestimonialItemViewModel[];
		class?: string;
	};

	let { itemsVm, class: className = '' }: Props = $props();
</script>

<div
	class="columns-1 gap-4 sm:columns-2 lg:columns-3 {className}"
	style="column-gap: 1rem;"
	aria-label="Customer reviews masonry"
>
	{#each itemsVm as itemVm (itemVm.id)}
		<div class="mb-4 break-inside-avoid">
			<Testimonial1Small {itemVm} />
		</div>
	{/each}
</div>