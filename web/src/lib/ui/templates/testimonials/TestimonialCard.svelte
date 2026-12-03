<script lang="ts">
	import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import TestimonialRating from '$lib/ui/templates/testimonials/TestimonialRating.svelte';
	import TestimonialReviewerAvatar from '$lib/ui/templates/testimonials/TestimonialReviewerAvatar.svelte';
	import { getTestimonialPlatformIconName } from '$lib/ui/templates/testimonials/testimonialUi';

	type Props = {
		itemVm: PublicTestimonialItemViewModel;
		variant?: 'default' | 'compact' | 'featured';
		class?: string;
	};

	let { itemVm, variant = 'default', class: className = '' }: Props = $props();

	const platformIconName = $derived(getTestimonialPlatformIconName(itemVm.source.platform));
	const reviewLinkLabel = $derived(
		`Read ${itemVm.name}'s review on ${itemVm.source.label} (opens in a new tab)`
	);

	const cardPadding = $derived(
		variant === 'compact' ? 'p-4' : variant === 'featured' ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
	);
	const quoteClass = $derived(
		variant === 'featured'
			? 'text-base leading-relaxed sm:text-lg'
			: 'text-sm leading-relaxed sm:text-base'
	);
</script>

<article
	class="flex h-full flex-col rounded-xl border border-base-content/10 bg-base-100 shadow-sm {cardPadding} {className}"
>
	<TestimonialRating rating={itemVm.rating} class="mb-3" />

	<blockquote class="flex-1">
		<p class="{quoteClass} text-base-content/90">&ldquo;{itemVm.quote}&rdquo;</p>
	</blockquote>

	<footer class="mt-4 flex flex-col gap-3 border-t border-base-content/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
		<div class="flex min-w-0 items-center gap-3">
			<TestimonialReviewerAvatar name={itemVm.name} avatarSrc={itemVm.avatarSrc} class="size-11" />
			<div class="min-w-0">
				<p class="truncate text-sm font-semibold text-base-content">{itemVm.name}</p>
				<p class="line-clamp-2 text-xs text-base-content/60">{itemVm.role}</p>
			</div>
		</div>

		<ExternalLink
			href={itemVm.source.reviewUrl}
			class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-base-content/15 bg-base-200/60 px-3 py-1.5 text-xs font-medium text-base-content/80 transition-colors hover:border-base-content/25 hover:bg-base-200"
			ariaLabel={reviewLinkLabel}
		>
			<AbstractIcon
				name={platformIconName}
				width="14"
				height="14"
				class="size-3.5 shrink-0"
				aria-hidden="true"
			/>
			<span>{itemVm.source.label}</span>
		</ExternalLink>
	</footer>
</article>