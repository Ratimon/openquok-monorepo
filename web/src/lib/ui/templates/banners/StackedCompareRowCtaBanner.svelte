<script lang="ts">
	import type { PublicPricingCompareRowLabelIconsOptions } from '$lib/billing/constants/publicPricingCompareRowLabelIcons';

	import { cn } from '$lib/ui/helpers/common';

	import { compareRowCtaBannerIcons } from '$lib/ui/templates/banners/compareRowCtaBannerIcons';
	import type { CompareRowCtaBannerRow } from '$lib/ui/templates/banners/compareRowCtaBanner.types';
	import PublicPricingCompareRowIconStack from '$lib/ui/components/pricing/PublicPricingCompareRowIconStack.svelte';
	import BannerCtaLink from '$lib/ui/templates/banners/BannerCtaLink.svelte';

	type Props = {
		title: string;
		description: string;
		ctaText: string;
		ctaHref: string;
		compareRow: CompareRowCtaBannerRow;
		iconLimit?: number;
		headingId?: string;
		class?: string;
	};

	let {
		title,
		description,
		ctaText,
		ctaHref,
		compareRow,
		iconLimit,
		headingId = 'stacked-compare-row-cta-banner-heading',
		class: className = ''
	}: Props = $props();

	const iconOptions = $derived.by((): PublicPricingCompareRowLabelIconsOptions | undefined =>
		iconLimit != null ? { limit: iconLimit } : undefined
	);

	const rowIcons = $derived(compareRowCtaBannerIcons(compareRow.rowId, iconOptions));
</script>

<section
	class={cn('w-full', className)}
	aria-labelledby={headingId}
	data-testid="stacked-compare-row-cta-banner"
>
	<div
		class="flex flex-col gap-3 rounded-xl border border-base-300/90 bg-base-100 p-4 shadow-sm ring-1 ring-base-content/[0.03]"
	>
		{#if rowIcons?.length}
			<div class="flex flex-col gap-2">
				<PublicPricingCompareRowIconStack icons={rowIcons} size="compact" overlap={false} />
				<p class="text-[0.6875rem] font-medium uppercase tracking-wide text-base-content/45">
					{compareRow.label}
				</p>
			</div>
		{/if}

		<div class="space-y-1.5">
			<h2 id={headingId} class="text-[0.9375rem] font-semibold leading-snug text-base-content">
				{title}
			</h2>
			<p class="text-sm leading-relaxed text-base-content/65">{description}</p>
		</div>

		<BannerCtaLink {ctaText} {ctaHref} variant="outline" class="mt-0.5 w-full" />
	</div>
</section>