<script lang="ts">
	import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

	import { computeTestimonialAggregateRating } from '$lib/ui/templates/testimonials/testimonialUi';
	import TestimonialRating from '$lib/ui/templates/testimonials/TestimonialRating.svelte';
	import TestimonialReviewerAvatar from '$lib/ui/templates/testimonials/TestimonialReviewerAvatar.svelte';

	type Props = {
		itemsVm: readonly PublicTestimonialItemViewModel[];
		class?: string;
	};

	let { itemsVm, class: className = '' }: Props = $props();

	const aggregate = $derived(computeTestimonialAggregateRating(itemsVm));
</script>

<div class="flex flex-col items-center gap-3 sm:flex-row sm:justify-center {className}">
	<div class="flex items-center pl-2" aria-hidden="true">
		{#each itemsVm as itemVm, index (itemVm.id)}
			<div
				class="ring-base-100 -ml-2 first:ml-0"
				style:z-index={itemsVm.length - index}
			>
				<TestimonialReviewerAvatar
					name={itemVm.name}
					avatarSrc={itemVm.avatarSrc}
					class="size-10 ring-2 ring-base-100 sm:size-11"
				/>
			</div>
		{/each}
	</div>
	<TestimonialRating
		rating={aggregate.average}
		showAggregateLine={true}
		reviewCount={aggregate.count}
	/>
</div>