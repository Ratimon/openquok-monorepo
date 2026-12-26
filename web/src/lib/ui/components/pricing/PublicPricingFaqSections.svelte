<script lang="ts">
	import type { PublicPricingFaqSection } from '$lib/content/constants/faq/pricing/types';
	import type { LandingHeroTheme } from '$lib/ui/templates/landing-page/landingHeroTheme';

	import PublicFaq from '$lib/ui/templates/faq/PublicFaq.svelte';

	type Props = {
		sections: readonly PublicPricingFaqSection[];
		heroTheme: LandingHeroTheme;
	};

	let { sections, heroTheme }: Props = $props();
</script>

{#each sections as section, index (section.anchorId)}
	<PublicFaq
		{heroTheme}
		sectionId={section.anchorId}
		faqSubtitle={section.faqSubtitle}
		faqTitle={section.faqTitle}
		faqDescription={section.faqDescription}
		faqItems={[...section.faqItems]}
		sectionClass="{index === 0 ? 'mt-24' : 'mt-20'} scroll-mt-28"
	/>
{/each}