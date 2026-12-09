<script lang="ts">
	import { cn } from '$lib/ui/helpers/common';

	import BannerCtaLink from '$lib/ui/templates/banners/BannerCtaLink.svelte';

	type Props = {
		title: string;
		ctaText: string;
		ctaHref: string;
		imageSrc: string;
		imageAlt: string;
		headingId?: string;
		class?: string;
	};

	let {
		title,
		ctaText,
		ctaHref,
		imageSrc,
		imageAlt,
		headingId = 'diagonal-split-image-cta-banner-heading',
		class: className = ''
	}: Props = $props();
</script>

<section
	class={cn('w-full', className)}
	aria-labelledby={headingId}
	data-testid="diagonal-split-image-cta-banner"
>
	<div
		class="relative min-h-36 overflow-hidden rounded-2xl border border-base-300 bg-base-200 shadow-sm sm:min-h-[8.75rem]"
	>
		<img
			src={imageSrc}
			alt={imageAlt}
			width={960}
			height={400}
			class="absolute inset-0 size-full object-cover object-center sm:object-right"
			loading="lazy"
			decoding="async"
		/>

		<div
			class="relative flex min-h-36 flex-col justify-center gap-4 bg-base-100/95 px-5 py-6 backdrop-blur-[2px] sm:min-h-[8.75rem] sm:max-w-[min(100%,38rem)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:bg-base-100 sm:px-6 sm:py-5 sm:backdrop-blur-none lg:max-w-[68%] diagonal-split-panel"
		>
			<h2 id={headingId} class="text-lg font-bold leading-snug text-base-content sm:text-xl">
				{title}
			</h2>

			<BannerCtaLink {ctaText} {ctaHref} variant="accent" class="w-full shrink-0 sm:w-auto" />
		</div>
	</div>
</section>

<style>
	@media (min-width: 640px) {
		.diagonal-split-panel {
			clip-path: polygon(0 0, 100% 0, 88% 100%, 0 100%);
		}
	}
</style>