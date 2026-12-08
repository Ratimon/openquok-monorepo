<script lang="ts">
	import type { BlogPostBySlugPublicViewModel } from '$lib/blogs/GetBlog.presenter.svelte';

	import {
		blogPostHasProductSeoBlock,
		isBlogTopicEligibleForHowTo
	} from '$lib/blogs/constants/blogSeoSchemaTopics';
	import { buildPublicMarketingTestimonialsSectionPageVm } from '$lib/content/utils/buildPublicMarketingTestimonialsSectionPageVm';
	import { prepareBlogRichTextForDisplay } from '$lib/blogs/utils';

	import FaqAccordion from '$lib/ui/templates/faq/FaqAccordion.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import PublicTestimonialsSection from '$lib/ui/templates/testimonials/PublicTestimonialsSection.svelte';

	const productTestimonialsSectionVm = buildPublicMarketingTestimonialsSectionPageVm();

	type Props = {
		postVm: BlogPostBySlugPublicViewModel;
		class?: string;
	};

	let { postVm, class: className = '' }: Props = $props();

	const topicSlug = $derived(postVm.topic?.slug ?? null);
	const topicId = $derived(postVm.topic?.id ?? null);

	const showFaq = $derived((postVm.faqItems?.length ?? 0) > 0);
	const showHowTo = $derived(
		isBlogTopicEligibleForHowTo(topicSlug, topicId) && (postVm.howtoSteps?.length ?? 0) > 0
	);
	const showProduct = $derived(
		blogPostHasProductSeoBlock({
			topicSlug,
			topicId,
			productName: postVm.product?.name,
			productDescription: postVm.product?.description
		})
	);
	const howToHeading = $derived(postVm.howtoName?.trim() || postVm.title.trim());
</script>

{#if showFaq || showHowTo || showProduct}
	<div class={className}>
		{#if showFaq && postVm.faqItems}
			<section id="blog-post-faq" class="mt-10 space-y-4" aria-labelledby="blog-post-faq-heading">
				<h2 id="blog-post-faq-heading" class="text-2xl font-bold text-base-content">
					Frequently asked questions
				</h2>
				<div class="flex flex-col gap-3">
					{#each postVm.faqItems as item, index (index)}
						<FaqAccordion
							title={item.question}
							description={prepareBlogRichTextForDisplay(item.answer)}
						/>
					{/each}
				</div>
			</section>
		{/if}

		{#if showHowTo && postVm.howtoSteps}
			<section id="blog-post-howto" class="mt-10 space-y-4" aria-labelledby="blog-post-howto-heading">
				<p class="text-sm font-medium text-base-content/60">Step-by-step summary</p>
				<h2 id="blog-post-howto-heading" class="text-2xl font-bold text-base-content">
					{howToHeading}
				</h2>
				<ol class="list-none space-y-6">
					{#each postVm.howtoSteps as step, index (index)}
						<li class="rounded-lg border border-base-300 bg-base-200/50 p-4">
							<h3 class="text-lg font-semibold text-base-content">
								<span class="mr-2 text-base-content/60">{index + 1}.</span>
								{step.name}
							</h3>
							<div
								class="blog-howto-step-prose prose prose-sm mt-2 max-w-none text-base-content/80 prose-p:text-base-content/80 prose-strong:text-base-content prose-a:text-primary prose-code:text-base-content [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:opacity-90"
							>
								{@html prepareBlogRichTextForDisplay(step.text)}
							</div>
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if showProduct && postVm.product}
			<section id="blog-post-product" class="mt-10" aria-labelledby="blog-post-product-heading">
				<div class="rounded-lg border border-base-300 bg-base-200/50 p-5">
					<h2 id="blog-post-product-heading" class="text-xl font-bold text-base-content">
						{postVm.product.name}
					</h2>
					<p class="mt-2 text-base-content/80">
						{postVm.product.description}
					</p>
					{#if postVm.product.brand?.trim()}
						<p class="mt-3 text-sm text-base-content/60">
							Brand: {postVm.product.brand.trim()}
						</p>
					{/if}
					{#if postVm.product.url?.trim()}
						<p class="mt-3">
							<ExternalLink href={postVm.product.url.trim()} class="link link-primary font-medium">
								Learn more
							</ExternalLink>
						</p>
					{/if}
				</div>
				<div class="mt-10 -mx-4 w-[calc(100%+2rem)] sm:-mx-6 sm:w-[calc(100%+3rem)] lg:-mx-8 lg:w-[calc(100%+4rem)]">
					<PublicTestimonialsSection
						itemsVm={productTestimonialsSectionVm.itemsVm}
						sectionVm={productTestimonialsSectionVm.sectionVm}
						sectionClass="py-8 sm:py-10"
					/>
				</div>
			</section>
		{/if}
	</div>
{/if}
