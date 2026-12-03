<script lang="ts">
	import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

	import { onMount } from 'svelte';
	import { Motion } from 'svelte-motion';

	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import TestimonialRating from '$lib/ui/templates/testimonials/TestimonialRating.svelte';
	import TestimonialReviewerAvatar from '$lib/ui/templates/testimonials/TestimonialReviewerAvatar.svelte';
	import { getTestimonialPlatformIconName } from '$lib/ui/templates/testimonials/testimonialUi';

	type Props = {
		itemsVm: readonly PublicTestimonialItemViewModel[];
		autoplay?: boolean;
		autoplayIntervalMs?: number;
		class?: string;
	};

	let {
		itemsVm,
		autoplay = false,
		autoplayIntervalMs = 6000,
		class: className = ''
	}: Props = $props();

	let active = $state(0);
	let reduceMotion = $state(true);

	const activeItemVm = $derived(itemsVm[active] ?? itemsVm[0] ?? null);
	const platformIconName = $derived(
		activeItemVm
			? getTestimonialPlatformIconName(activeItemVm.source.platform)
			: icons.Star.name
	);

	function handleNext() {
		if (itemsVm.length === 0) return;
		active = (active + 1) % itemsVm.length;
	}

	function handlePrev() {
		if (itemsVm.length === 0) return;
		active = (active - 1 + itemsVm.length) % itemsVm.length;
	}

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	});

	$effect(() => {
		if (!autoplay || itemsVm.length <= 1) return;

		const interval = setInterval(handleNext, autoplayIntervalMs);
		return () => clearInterval(interval);
	});
</script>

{#if activeItemVm}
	<div
		class="mx-auto w-full max-w-4xl rounded-2xl border border-base-content/10 bg-base-100 p-6 shadow-md sm:p-8 {className}"
		role="region"
		aria-roledescription="carousel"
		aria-label="Featured customer review"
	>
		<div class="grid gap-8 md:grid-cols-[auto_1fr] md:items-start">
			{#key active}
				{#if reduceMotion}
					<div class="flex justify-center md:justify-start">
						<TestimonialReviewerAvatar
							name={activeItemVm.name}
							avatarSrc={activeItemVm.avatarSrc}
							class="size-20 sm:size-24"
						/>
					</div>
				{:else}
					<Motion
						initial={{ opacity: 0, scale: 0.92, filter: 'blur(6px)' }}
						animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
						transition={{ duration: 0.35, ease: 'easeOut' }}
						let:motion
					>
						<div use:motion class="flex justify-center md:justify-start">
							<TestimonialReviewerAvatar
								name={activeItemVm.name}
								avatarSrc={activeItemVm.avatarSrc}
								class="size-20 sm:size-24"
							/>
						</div>
					</Motion>
				{/if}
			{/key}

			<div class="flex min-w-0 flex-col gap-4">
				<TestimonialRating rating={activeItemVm.rating} />

				{#key active}
					<blockquote>
						{#if reduceMotion}
							<p class="text-base leading-relaxed text-base-content/90 sm:text-lg">
								&ldquo;{activeItemVm.quote}&rdquo;
							</p>
						{:else}
							<p class="text-base leading-relaxed text-base-content/90 sm:text-lg">
								<span class="text-base-content/50">&ldquo;</span>
								{#each activeItemVm.quote.split(' ') as word, wordIndex (wordIndex)}
									<Motion
										initial={{ filter: 'blur(8px)', opacity: 0, y: 4 }}
										animate={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
										transition={{
											duration: 0.2,
											ease: 'easeInOut',
											delay: 0.015 * wordIndex
										}}
										let:motion
									>
										<span use:motion class="inline-block">
											{word}&nbsp;
										</span>
									</Motion>
								{/each}
								<span class="text-base-content/50">&rdquo;</span>
							</p>
						{/if}
					</blockquote>
				{/key}

				<div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
					<div class="min-w-0">
						<p class="font-semibold text-base-content">{activeItemVm.name}</p>
						<p class="text-sm text-base-content/60">{activeItemVm.role}</p>
					</div>

					<ExternalLink
						href={activeItemVm.source.reviewUrl}
						class="inline-flex items-center gap-1.5 rounded-full border border-base-content/15 bg-base-200/60 px-3 py-1.5 text-xs font-medium text-base-content/80 hover:bg-base-200"
						ariaLabel="Read review on {activeItemVm.source.label}"
					>
						<AbstractIcon
							name={platformIconName}
							width="14"
							height="14"
							class="size-3.5 shrink-0"
							aria-hidden="true"
						/>
						{activeItemVm.source.label}
					</ExternalLink>
				</div>

				{#if itemsVm.length > 1}
					<div class="flex items-center justify-between gap-4 pt-2">
						<p class="text-xs text-base-content/50">
							{active + 1} of {itemsVm.length}
						</p>
						<div class="flex gap-2">
							<button
								type="button"
								class="flex size-9 items-center justify-center rounded-full bg-base-200 text-base-content/70 transition-colors hover:bg-base-300 hover:text-base-content"
								aria-label="Previous review"
								onclick={handlePrev}
							>
								<AbstractIcon
									name={icons.ChevronLeft.name}
									width="18"
									height="18"
									aria-hidden="true"
								/>
							</button>
							<button
								type="button"
								class="flex size-9 items-center justify-center rounded-full bg-base-200 text-base-content/70 transition-colors hover:bg-base-300 hover:text-base-content"
								aria-label="Next review"
								onclick={handleNext}
							>
								<AbstractIcon
									name={icons.ChevronRight.name}
									width="18"
									height="18"
									aria-hidden="true"
								/>
							</button>
						</div>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}