<script lang="ts">
	import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

	import Testimonial1Small from '$lib/ui/templates/testimonials/Testimonial1Small.svelte';
	import TestimonialCard from '$lib/ui/templates/testimonials/TestimonialCard.svelte';

	type Props = {
		itemsVm: readonly PublicTestimonialItemViewModel[];
		/** Which review gets the large featured card; defaults to the first item. */
		featuredId?: PublicTestimonialItemViewModel['id'];
		class?: string;
	};

	let { itemsVm, featuredId, class: className = '' }: Props = $props();

	const featuredVm = $derived(
		itemsVm.find((itemVm) => itemVm.id === featuredId) ?? itemsVm[0] ?? null
	);
	const secondaryVm = $derived(
		featuredVm ? itemsVm.filter((itemVm) => itemVm.id !== featuredVm.id) : []
	);
</script>

{#if featuredVm}
	<div class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-8 {className}">
		<TestimonialCard itemVm={featuredVm} variant="featured" />
		<div class="flex flex-col gap-4">
			{#each secondaryVm as itemVm (itemVm.id)}
				<Testimonial1Small {itemVm} />
			{/each}
		</div>
	</div>
{/if}