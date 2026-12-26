<script lang="ts">
	import type { PublicPricingPageHeroCopy } from '$lib/billing/constants/publicPricingPageSeo';
	import type { PublicPricingCadence } from '$lib/billing/constants/publicPricingCadence';
	import type { PublicPricingProductLine } from '$lib/billing/constants/publicPricingProductLines';
	import type { SubscriptionPeriod } from 'openquok-common';

	import { PUBLIC_PRICING_PAGE_SEO } from '$lib/billing/constants/publicPricingPageSeo';
	import {
		allowsPublicPricingOneTimeCadence,
		isPublicPricingSubscriptionPlusLaunchLayout,
		showsPublicPricingLaunchDealsSection
	} from '$lib/billing/constants/publicPricingCadence';
	import {
		PUBLIC_PRICING_COMBINED_CADENCE_FOOTNOTE,
		PUBLIC_PRICING_FILTERED_PRODUCT_LINE_FOOTNOTE,
		PUBLIC_PRICING_LAUNCHPAD_PRODUCT_LINE_FOOTNOTE,
		PUBLIC_PRICING_LAUNCHPAD_SUBSCRIPTION_FOOTNOTE
	} from '$lib/billing/constants/publicPricingProductLines';

	import PublicPricingCadenceToggle from '$lib/ui/components/pricing/PublicPricingCadenceToggle.svelte';
	import PublicPricingSubscriptionPeriodToggle from '$lib/ui/components/pricing/PublicPricingSubscriptionPeriodToggle.svelte';
	import PublicPricingProductLineSwitcher from '$lib/ui/components/pricing/PublicPricingProductLineSwitcher.svelte';
	import PublicPricingLandingBreadcrumb from '$lib/ui/templates/landing-page/PublicPricingLandingBreadcrumb.svelte';
	import LandingHeroHighlightedText from '$lib/ui/texts/LandingHeroHighlightedText.svelte';

	type Props = {
		cadence: PublicPricingCadence;
		onCadenceChange: (cadence: PublicPricingCadence) => void;
		period: SubscriptionPeriod;
		onPeriodChange: (period: SubscriptionPeriod) => void;
		productLine: PublicPricingProductLine;
		onProductLineChange: (line: PublicPricingProductLine) => void;
		hero?: PublicPricingPageHeroCopy;
		breadcrumbLabel?: string;
	};

	const defaultHero = PUBLIC_PRICING_PAGE_SEO.all.hero;

	let {
		cadence,
		onCadenceChange,
		period,
		onPeriodChange,
		productLine,
		onProductLineChange,
		hero = defaultHero,
		breadcrumbLabel = PUBLIC_PRICING_PAGE_SEO.all.breadcrumbLabel
	}: Props = $props();

	let disableOneTimeDeals = $derived(!allowsPublicPricingOneTimeCadence(productLine));

	let showSubscriptionPeriodToggle = $derived(
		isPublicPricingSubscriptionPlusLaunchLayout(cadence, productLine) &&
			(showsPublicPricingLaunchDealsSection(productLine) || productLine === 'all')
	);

	let productLineFootnote = $derived.by(() => {
		if (isPublicPricingSubscriptionPlusLaunchLayout(cadence, productLine)) {
			if (showsPublicPricingLaunchDealsSection(productLine) || productLine === 'all') {
				return PUBLIC_PRICING_COMBINED_CADENCE_FOOTNOTE;
			}
		}
		if (productLine === 'launchpad' && cadence === 'ONE_TIME') {
			return PUBLIC_PRICING_LAUNCHPAD_PRODUCT_LINE_FOOTNOTE;
		}
		if (productLine === 'launchpad') {
			return PUBLIC_PRICING_LAUNCHPAD_SUBSCRIPTION_FOOTNOTE;
		}
		if (productLine !== 'all') {
			return PUBLIC_PRICING_FILTERED_PRODUCT_LINE_FOOTNOTE;
		}
		return null;
	});

	function handleCadenceChange(next: PublicPricingCadence): void {
		onCadenceChange(next);
		if (next === 'MONTHLY' || next === 'YEARLY') {
			onPeriodChange(next);
		}
	}
</script>

<header class="mx-auto max-w-4xl px-4 text-center">
	<div class="flex justify-center">
		<PublicPricingLandingBreadcrumb {breadcrumbLabel} />
	</div>
	<h1 class="mt-4 text-3xl font-black tracking-tight text-balance sm:text-4xl md:text-5xl">
		<span class="block text-base-content">{hero.lead}</span>
		<span class="mt-2 block">
			<LandingHeroHighlightedText>{hero.highlight}</LandingHeroHighlightedText>
		</span>
		<span
			class="mt-2 block bg-gradient-to-r from-emerald-300 via-lime-300 to-amber-300 bg-clip-text text-transparent"
		>
			{hero.gradient}
		</span>
	</h1>
	<p class="mt-6 text-base font-medium leading-relaxed text-pretty text-base-content/70 sm:text-lg">
		{hero.description}
	</p>
	<p
		class="mt-4 text-sm font-semibold tracking-wide text-pretty text-base-content/60 sm:text-base"
	>
		{hero.subnote}
	</p>

	<div class="mt-8 flex w-full flex-col items-center gap-4">
		<PublicPricingProductLineSwitcher value={productLine} onChange={onProductLineChange} />
		<div class="flex w-full flex-col items-center gap-3">
			<div class="flex w-full justify-center [&_[data-slot=tabs]]:!w-auto">
				<PublicPricingCadenceToggle
					{cadence}
					onCadenceChange={handleCadenceChange}
					{disableOneTimeDeals}
				/>
			</div>
			{#if showSubscriptionPeriodToggle}
				<div class="flex flex-col items-center gap-1">
					<span class="text-xs font-semibold uppercase tracking-wide text-base-content/45">
						Subscription billing
					</span>
					<PublicPricingSubscriptionPeriodToggle {period} onPeriodChange={onPeriodChange} />
				</div>
			{/if}
		</div>
	</div>

	{#if productLineFootnote}
		<p class="mt-4 text-sm font-medium leading-relaxed text-pretty text-base-content/60">
			{productLineFootnote}
		</p>
	{/if}
</header>