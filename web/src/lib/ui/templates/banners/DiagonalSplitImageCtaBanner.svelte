<script lang="ts">
	import type { PublicPricingCompareRowLabelIconsOptions } from '$lib/billing/constants/publicPricingCompareRowLabelIcons';

	import { cn } from '$lib/ui/helpers/common';

	import { compareRowCtaBannerIcons } from '$lib/ui/templates/banners/compareRowCtaBannerIcons';
	import type { CompareRowCtaBannerRow } from '$lib/ui/templates/banners/compareRowCtaBanner.types';
	import PublicPricingCompareRowIconStack from '$lib/ui/components/pricing/PublicPricingCompareRowIconStack.svelte';
	import BannerCtaLink from '$lib/ui/templates/banners/BannerCtaLink.svelte';

	type ImageMediaProps = {
		imageSrc: string;
		imageAlt: string;
		compareRows?: never;
		compareRowIconLimit?: never;
	};

	type CompareRowsMediaProps = {
		imageSrc?: never;
		imageAlt?: never;
		compareRows: readonly CompareRowCtaBannerRow[];
		/** Defaults to pricing table caps when omitted. */
		compareRowIconLimit?: number;
	};

	type Props = {
		title: string;
		ctaText: string;
		ctaHref: string;
		headingId?: string;
		class?: string;
	} & (ImageMediaProps | CompareRowsMediaProps);

	let {
		title,
		ctaText,
		ctaHref,
		imageSrc,
		imageAlt,
		compareRows,
		compareRowIconLimit,
		headingId = 'diagonal-split-image-cta-banner-heading',
		class: className = ''
	}: Props = $props();

	const useCompareRows = $derived(compareRows != null && compareRows.length > 0);

	const compareRowIconOptions = $derived.by((): PublicPricingCompareRowLabelIconsOptions | undefined =>
		compareRowIconLimit != null ? { limit: compareRowIconLimit } : undefined
	);

	function iconsForCompareRow(rowId: CompareRowCtaBannerRow['rowId']) {
		return compareRowCtaBannerIcons(rowId, compareRowIconOptions);
	}
</script>

<section
	class={cn('w-full', className)}
	aria-labelledby={headingId}
	data-testid="diagonal-split-image-cta-banner"
>
	<div
		class={cn(
			'relative overflow-hidden rounded-2xl border border-base-300 bg-base-200 shadow-sm',
			useCompareRows ? 'min-h-[11.5rem] sm:min-h-[8.75rem]' : 'min-h-36 sm:min-h-[8.75rem]'
		)}
	>
		{#if useCompareRows}
			<div
				class="absolute inset-y-0 right-0 left-[36%] hidden flex-col items-center justify-center bg-gradient-to-br from-base-200 via-base-300/70 to-base-200 px-4 py-4 sm:flex sm:px-6"
				aria-hidden="true"
			>
				<div class="flex w-full max-w-md flex-col items-center gap-4">
					{#each compareRows as row (row.rowId)}
						{@const rowIcons = iconsForCompareRow(row.rowId)}
						{#if rowIcons?.length}
							<div class="flex w-full flex-col items-center gap-2">
								<span
									class="text-[0.6875rem] font-semibold uppercase tracking-wide text-base-content/50"
								>
									{row.label}
								</span>
								<PublicPricingCompareRowIconStack icons={rowIcons} size="prominent" />
							</div>
						{/if}
					{/each}
				</div>
			</div>
		{:else}
			<img
				src={imageSrc}
				alt={imageAlt}
				width={960}
				height={400}
				class="absolute inset-0 size-full object-cover object-center sm:object-right"
				loading="lazy"
				decoding="async"
			/>
		{/if}

		<div
			class={cn(
				'relative flex min-h-36 flex-col justify-center bg-base-100/95 px-5 py-6 backdrop-blur-[2px] sm:min-h-[8.75rem] sm:bg-base-100 sm:px-6 sm:py-5 sm:backdrop-blur-none',
				useCompareRows
					? 'gap-4 sm:max-w-[38%] sm:gap-3 diagonal-split-panel-compare'
					: 'gap-4 sm:max-w-[min(100%,38rem)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 lg:max-w-[68%] diagonal-split-panel'
			)}
		>
			{#if useCompareRows}
				<div class="flex min-w-0 flex-col gap-3">
					<h2 id={headingId} class="text-base font-bold leading-snug text-base-content sm:text-lg">
						{title}
					</h2>
					<BannerCtaLink {ctaText} {ctaHref} variant="accent" class="w-full sm:w-fit" />
				</div>
			{:else}
				<h2 id={headingId} class="text-lg font-bold leading-snug text-base-content sm:text-xl">
					{title}
				</h2>
				<BannerCtaLink {ctaText} {ctaHref} variant="accent" class="w-full shrink-0 sm:w-auto" />
			{/if}

			{#if useCompareRows}
				<div class="flex flex-col gap-4 border-t border-base-300/80 pt-4 sm:hidden" aria-hidden="true">
					{#each compareRows as row (row.rowId)}
						{@const rowIcons = iconsForCompareRow(row.rowId)}
						{#if rowIcons?.length}
							<div class="flex min-w-0 flex-col items-center gap-2">
								<span
									class="text-[0.6875rem] font-semibold uppercase tracking-wide text-base-content/50"
								>
									{row.label}
								</span>
								<PublicPricingCompareRowIconStack icons={rowIcons} size="prominent" />
							</div>
						{/if}
					{/each}
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	@media (min-width: 640px) {
		.diagonal-split-panel {
			clip-path: polygon(0 0, 100% 0, 88% 100%, 0 100%);
		}

		.diagonal-split-panel-compare {
			clip-path: polygon(0 0, 100% 0, 92% 100%, 0 100%);
		}
	}
</style>