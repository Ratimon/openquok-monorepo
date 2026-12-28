<script lang="ts">
	import type {
		LaunchShowcaseProductPageViewModel,
		LaunchShowcaseProductReviewsPageViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import {
		buildLaunchProductFaqIntroDescription,
		resolveLaunchProductPageFaqItems
	} from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';

	import LaunchShowcaseProductFaqAccordionItem from '$lib/ui/components/launch-showcase/LaunchShowcaseProductFaqAccordionItem.svelte';
	import PublicLandingRichText from '$lib/ui/templates/landing-page/PublicLandingRichText.svelte';

	type Props = {
		productVm: LaunchShowcaseProductPageViewModel;
		productReviewsVm?: LaunchShowcaseProductReviewsPageViewModel | null;
	};

	let { productVm, productReviewsVm = null }: Props = $props();

	const profile = $derived(productVm.profile);

	const reviewsSummary = $derived(
		productReviewsVm?.summary?.reviewCount
			? {
					reviewCount: productReviewsVm.summary.reviewCount,
					averageRating: productReviewsVm.summary.averageRating
				}
			: null
	);

	const faqItems = $derived(
		resolveLaunchProductPageFaqItems({
			productName: profile.name,
			slug: productVm.slug,
			approvedAt: productVm.approvedAt,
			websiteFollow: productVm.websiteFollow,
			profile,
			reviewsSummary,
			savedFaqs: profile.productPageFaq
		})
	);

	const introHtml = $derived(
		buildLaunchProductFaqIntroDescription({
			productName: profile.name,
			profile
		})
	);
</script>

<div class="mt-4 space-y-4">
	<PublicLandingRichText
		html={introHtml}
		tag="div"
		class="text-sm leading-relaxed text-base-content/85"
	/>

	<div class="flex flex-col gap-3">
		{#each faqItems as item, index (item.question)}
			<LaunchShowcaseProductFaqAccordionItem
				title={item.question}
				description={item.answer}
				startOpen={index === 0}
			/>
		{/each}
	</div>
</div>