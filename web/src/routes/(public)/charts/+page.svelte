<script lang="ts">
	import type { PageData } from './$types';

	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import PublicSocialChartFullSection from '$lib/ui/templates/launch-showcase/PublicSocialChartFullSection.svelte';
	import PublicFaq from '$lib/ui/templates/faq/PublicFaq.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';
	import { landingHeroTheme } from '$lib/ui/templates/landing-page/landingHeroTheme';

	type Props = { data: PageData };

	let { data }: Props = $props();

	let schemaData = $derived(data.schemaData);
	let chartVm = $derived(data.chartVm);
	let filters = $derived(data.filters);
	let isLoggedIn = $derived(data.isLoggedIn ?? false);
	let communityFaq = $derived(data.communityFaq);
</script>

<JsonLdHead schemaData={schemaData} />

<PublicSocialChartFullSection rows={chartVm.rows} {filters} {isLoggedIn} />

{#if communityFaq}
	<SectionOuterContainer>
		<div id="community-notes-faq">
			<PublicFaq
				heroTheme={landingHeroTheme}
				faqSubtitle={communityFaq.faqSubtitle}
				faqTitle={communityFaq.faqTitle}
				faqDescription={communityFaq.faqDescription}
				faqItems={[...communityFaq.faqItems]}
				sectionClass="py-12 sm:py-16"
			/>
		</div>
	</SectionOuterContainer>
{/if}