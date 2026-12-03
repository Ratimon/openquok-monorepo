<script lang="ts">
	import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

	import TestimonialRating from '$lib/ui/templates/testimonials/TestimonialRating.svelte';
	import TestimonialReviewerAvatar from '$lib/ui/templates/testimonials/TestimonialReviewerAvatar.svelte';

	type Props = {
		itemVm: PublicTestimonialItemViewModel;
		class?: string;
	};

	let { itemVm, class: className = '' }: Props = $props();
</script>

<figure class="rounded-lg border border-base-content/10 bg-base-100/80 p-4 {className}">
	<TestimonialRating rating={itemVm.rating} class="mb-2" />
	<blockquote>
		<p class="text-sm leading-relaxed text-base-content/85">&ldquo;{itemVm.quote}&rdquo;</p>
	</blockquote>
	<figcaption class="mt-3 flex items-center gap-2">
		<TestimonialReviewerAvatar name={itemVm.name} avatarSrc={itemVm.avatarSrc} class="size-8" />
		<div class="min-w-0">
			<p class="truncate text-xs font-semibold text-base-content">{itemVm.name}</p>
			<p class="text-[11px] text-base-content/55">{itemVm.source.label}</p>
		</div>
	</figcaption>
</figure>