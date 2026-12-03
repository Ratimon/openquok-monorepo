<script lang="ts">
	import type {
		PublicTestimonialItemViewModel,
		PublicTestimonialsSectionViewModel
	} from '$lib/ui/templates/testimonials/publicTestimonialViewModel';
	import AnimatedTestimonials from '$lib/ui/templates/testimonials/AnimatedTestimonials.svelte';
	import PublicLandingSectionHeading from '$lib/ui/templates/titles/PublicLandingSectionHeading.svelte';
	import Testimonials3 from '$lib/ui/templates/testimonials/Testimonials3.svelte';
	import TestimonialsAvatars from '$lib/ui/templates/testimonials/TestimonialsAvatars.svelte';
	import { landingTitleHasMultipleParts } from '$lib/ui/templates/titles/splitPublicLandingTitleParts';
	import { landingHeroTheme, type LandingHeroTheme } from '$lib/ui/templates/landing-page/landingHeroTheme';

	type Props = {
		heroTheme?: LandingHeroTheme;
		itemsVm: readonly PublicTestimonialItemViewModel[];
		sectionVm: PublicTestimonialsSectionViewModel;
		sectionClass?: string;
	};

	let {
		heroTheme = landingHeroTheme,
		itemsVm,
		sectionVm,
		sectionClass = 'py-16 sm:py-20'
	}: Props = $props();

	const headingId = 'public-testimonials-heading';
</script>

<section
	id="testimonials"
	class="scroll-mt-24 {sectionClass} relative isolate"
	aria-labelledby={headingId}
>
	<div class="container mx-auto max-w-7xl px-4">
		<div class="mx-auto max-w-3xl space-y-4 text-center">
			{#if sectionVm.subtitle}
				<p class={heroTheme.subtitleClass}>
					{sectionVm.subtitle}
				</p>
			{/if}

			{#if sectionVm.title}
				<PublicLandingSectionHeading
					{headingId}
					title={sectionVm.title}
					{heroTheme}
					gradientMode={landingTitleHasMultipleParts(sectionVm.title) ? 'part' : 'segment'}
				/>
			{/if}

			{#if sectionVm.description}
				<p class={heroTheme.descriptionClass}>
					{sectionVm.description}
				</p>
			{/if}
		</div>

		<div class="mt-10 space-y-10">
			<TestimonialsAvatars {itemsVm} />
			<AnimatedTestimonials {itemsVm} autoplay={false} />
			<Testimonials3 {itemsVm} />
		</div>
	</div>
</section>