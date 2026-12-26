<script lang="ts">
	import type { LandingHeroTheme } from '$lib/ui/templates/landing-page/landingHeroTheme';

	import { PUBLIC_FAQ_ITEMS, type PublicFaqItem } from '$lib/content/constants/faq';
	import { getPublicFaqConfigDefaults } from '$lib/config/constants/config';

	import FaqAccordion from '$lib/ui/templates/faq/FaqAccordion.svelte';
	import PublicLandingSectionHeading from '$lib/ui/templates/titles/PublicLandingSectionHeading.svelte';
	import { landingTitleHasMultipleParts } from '$lib/ui/templates/titles/splitPublicLandingTitleParts';

	type Props = {
		heroTheme: LandingHeroTheme;
		faqSubtitle?: string;
		faqTitle?: string;
		faqDescription?: string;
		faqConfigVm?: Record<string, string>;
		faqItems?: PublicFaqItem[];
		sectionClass?: string;
		/** Defaults to `faq` (home). Pricing passes per-product anchors. */
		sectionId?: string;
		headingId?: string;
	};

	let {
		heroTheme,
		faqSubtitle: faqSubtitleProp,
		faqTitle: faqTitleProp,
		faqDescription: faqDescriptionProp,
		faqConfigVm = {},
		faqItems = [],
		sectionClass = 'mt-24',
		sectionId = 'faq',
		headingId: headingIdProp
	}: Props = $props();

	const headingId = $derived(headingIdProp ?? `${sectionId}-heading`);
	const faqDefaults = getPublicFaqConfigDefaults();
	const resolvedFaqItems = $derived(
		faqItems.length > 0 ? faqItems : [...PUBLIC_FAQ_ITEMS]
	);

	const faqSubtitle = $derived(
		faqSubtitleProp || faqConfigVm.SUBTITLE || faqDefaults.SUBTITLE
	);
	const faqTitle = $derived(faqTitleProp || faqConfigVm.TITLE || faqDefaults.TITLE);
	const faqDescription = $derived(
		faqDescriptionProp || faqConfigVm.DESCRIPTION || faqDefaults.DESCRIPTION
	);
</script>

<section
	id={sectionId}
	class="{sectionClass} relative isolate"
	aria-labelledby={headingId}
>
	<div
		class="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start lg:gap-14"
	>
		<div class="space-y-6 text-center lg:sticky lg:top-24 lg:text-left">
			{#if faqSubtitle}
				<p class={heroTheme.subtitleClass}>
					{faqSubtitle}
				</p>
			{/if}

			{#if faqTitle}
				<PublicLandingSectionHeading
					{headingId}
					title={faqTitle}
					{heroTheme}
					gradientMode={landingTitleHasMultipleParts(faqTitle) ? 'part' : 'segment'}
				/>
			{/if}

			{#if faqDescription}
				<p class={heroTheme.descriptionClass}>
					{faqDescription}
				</p>
			{/if}
		</div>

		<div class="flex flex-col gap-4">
			{#each resolvedFaqItems as item, index (index)}
				<FaqAccordion title={item.title} description={item.description} />
			{/each}
		</div>
	</div>
</section>
