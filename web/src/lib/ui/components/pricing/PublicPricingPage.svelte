<script lang="ts">
	import type { PublicPricingPageHeroCopy } from '$lib/billing/constants/publicPricingPageSeo';
	import type { PublicPricingCadence } from '$lib/billing/constants/publicPricingCadence';
	import {
		allowsPublicPricingOneTimeCadence,
		isPublicPricingLaunchView,
		isPublicPricingSubscriptionPlusLaunchLayout,
		showsPublicPricingLaunchDealsSection
	} from '$lib/billing/constants/publicPricingCadence';
	import type { PublicPricingProductLine } from '$lib/billing/constants/publicPricingProductLines';
	import type { PublicPricingFaqSection } from '$lib/content/constants/faq/pricing/types';
	import type { SubscriptionPeriod } from 'openquok-common';

	import { goto } from '$app/navigation';

	import { getPublicPricingPresenter } from '$lib/billing';
	import { publicPricingPathForProductLine } from '$lib/billing/constants/publicPricingPageSeo';
	import {
		ACCOUNT_BILLING_TAB_LAUNCH,
		accountBillingTabHref
	} from '$lib/billing/constants/accountBillingTabs';
	import { getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { route } from '$lib/utils/path';

	import {
		CENTERED_DARK_CTA_BANNER_DESCRIPTION,
		CENTERED_DARK_CTA_BANNER_TITLE,
		PUBLIC_BANNER_CTA_TEXT,
		PUBLIC_HUB_DOCS_BANNERS
	} from '$lib/config/constants/config';
	import {
		landingHeroTheme,
		type LandingHeroTheme
	} from '$lib/ui/templates/landing-page/landingHeroTheme';

	import AccentSplitCtaBanner from '$lib/ui/templates/banners/AccentSplitCtaBanner.svelte';
	import CenteredDarkCtaBanner from '$lib/ui/templates/banners/CenteredDarkCtaBanner.svelte';
	import PublicPricingCompareSection from '$lib/ui/components/pricing/PublicPricingCompareSection.svelte';
	import PublicPricingFaqSections from '$lib/ui/components/pricing/PublicPricingFaqSections.svelte';
	import PublicPricingHero from '$lib/ui/components/pricing/PublicPricingHero.svelte';
	import PublicPricingPlanCards from '$lib/ui/components/pricing/PublicPricingPlanCards.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';

	type Props = {
		isLoggedIn: boolean;
		productLine: PublicPricingProductLine;
		pricingHero: PublicPricingPageHeroCopy;
		pricingBreadcrumbLabel: string;
		defaultPeriod?: SubscriptionPeriod;
		defaultCadence?: PublicPricingCadence;
		publicFaqSectionsVm: readonly PublicPricingFaqSection[];
	};

	let {
		isLoggedIn,
		productLine,
		pricingHero,
		pricingBreadcrumbLabel,
		defaultPeriod = 'MONTHLY',
		defaultCadence,
		publicFaqSectionsVm
	}: Props = $props();

	let initialCadence = $derived.by((): PublicPricingCadence => {
		if (defaultCadence) return defaultCadence;
		if (productLine === 'launchpad') return 'ALL';
		return defaultPeriod;
	});

	let cadence = $state<PublicPricingCadence>('MONTHLY');
	let hasUserChosenCadence = $state(false);
	let effectiveCadence = $derived.by(() => (hasUserChosenCadence ? cadence : initialCadence));

	let period = $state<SubscriptionPeriod>('MONTHLY');
	let hasUserChosenPeriod = $state(false);
	let effectivePeriod = $derived.by(() =>
		effectiveCadence === 'MONTHLY' || effectiveCadence === 'YEARLY'
			? effectiveCadence
			: hasUserChosenPeriod
				? period
				: defaultPeriod
	);

	let isCombinedView = $derived(
		isPublicPricingSubscriptionPlusLaunchLayout(effectiveCadence, productLine)
	);
	let isLaunchOnlyView = $derived(isPublicPricingLaunchView(effectiveCadence, productLine));
	let showLaunchDealsSection = $derived(
		showsPublicPricingLaunchDealsSection(productLine) && (isCombinedView || isLaunchOnlyView)
	);

	let subscriptionVm = $derived.by(() => {
		if (isLaunchOnlyView) return null;
		const buildCadence: PublicPricingCadence =
			effectiveCadence === 'ALL'
				? 'ALL'
				: effectiveCadence === 'YEARLY' || effectiveCadence === 'MONTHLY'
					? effectiveCadence
					: effectivePeriod;
		return getPublicPricingPresenter.buildPageVm(buildCadence, productLine, effectivePeriod);
	});

	let launchVm = $derived(
		showLaunchDealsSection ? getPublicPricingPresenter.buildLaunchSectionVm() : null
	);

	let isLaunchView = $derived(isLaunchOnlyView);
	let disableOneTimeDeals = $derived(!allowsPublicPricingOneTimeCadence(productLine));
	let showLaunchCreditPacks = $derived(
		showsPublicPricingLaunchDealsSection(productLine) &&
			(launchVm?.creditPlans?.length ?? 0) > 0
	);

	function navigateToProductLine(line: PublicPricingProductLine) {
		const targetPath = publicPricingPathForProductLine(line);
		void goto(targetPath, { keepFocus: true, noScroll: true });
	}

	const rootPathSignUp = getRootPathSignup();
	const signUpPath = route(rootPathSignUp);
	const accountLaunchBillingPath = accountBillingTabHref(ACCOUNT_BILLING_TAB_LAUNCH);

	let ctaHref = $derived(
		isLaunchView
			? isLoggedIn
				? accountLaunchBillingPath
				: signUpPath
			: isLoggedIn
				? '/account/billing'
				: signUpPath
	);
	let ctaLabel = $derived(
		isLaunchView
			? isLoggedIn
				? 'Buy launch & credits'
				: 'Start for $0'
			: isLoggedIn
				? 'Manage billing'
				: 'Start for $0'
	);

	const faqHeroTheme: LandingHeroTheme = {
		...landingHeroTheme,
		subtitleClass: 'text-xs font-bold tracking-wider text-primary uppercase sm:text-sm',
		descriptionClass:
			'pt-2 text-base font-medium leading-relaxed text-pretty text-base-content/70 sm:text-lg'
	};

	const pricingHubDocsBanner = PUBLIC_HUB_DOCS_BANNERS.pricing;
</script>

<SectionOuterContainer class="py-10 md:py-16">
	<PublicPricingHero
		cadence={effectiveCadence}
		onCadenceChange={(next) => {
			cadence = next;
			hasUserChosenCadence = true;
		}}
		period={effectivePeriod}
		onPeriodChange={(next) => {
			period = next;
			hasUserChosenPeriod = true;
			if (next === 'MONTHLY' || next === 'YEARLY') {
				cadence = next;
				hasUserChosenCadence = true;
			}
		}}
		{productLine}
		onProductLineChange={navigateToProductLine}
		hero={pricingHero}
		breadcrumbLabel={pricingBreadcrumbLabel}
	/>

	{#if isCombinedView && launchVm}
		<h2
			class="mt-4 text-center text-sm font-bold tracking-wider text-secondary uppercase"
			id="pricing-one-time-launches"
		>
			One-time launch deals
		</h2>
		<PublicPricingPlanCards plans={launchVm.plans} {ctaHref} {ctaLabel} />
	{/if}

	{#if isCombinedView && subscriptionVm}
		<h2
			class="mt-16 text-center text-sm font-bold tracking-wider text-primary uppercase"
			id="pricing-workspace-subscriptions"
		>
			Workspace subscriptions
		</h2>
		<PublicPricingPlanCards plans={subscriptionVm.plans} {ctaHref} {ctaLabel} />
	{:else if subscriptionVm}
		<PublicPricingPlanCards plans={subscriptionVm.plans} {ctaHref} {ctaLabel} />
	{:else if launchVm}
		<PublicPricingPlanCards plans={launchVm.plans} {ctaHref} {ctaLabel} />
	{/if}

	{#if showLaunchCreditPacks && launchVm?.creditPlans}
		<h2
			class="mt-12 text-center text-sm font-bold tracking-wider text-secondary uppercase"
			id="pricing-launch-credits"
		>
			Credit packs
		</h2>
		<p class="mx-auto mt-2 max-w-xl text-center text-sm text-base-content/60">
			Buy post-list credits when weekly leaderboard caps are not enough. Checkout from Account → Launches
			after sign-up.
		</p>
		<PublicPricingPlanCards plans={launchVm.creditPlans} {ctaHref} {ctaLabel} />
	{/if}

	{#if isCombinedView && launchVm}
		<PublicPricingCompareSection
			plans={launchVm.plans}
			compareSections={launchVm.compareSections}
			pricingKind={launchVm.pricingKind}
			cadence="ONE_TIME"
			period={effectivePeriod}
			onPeriodChange={(next) => {
				period = next;
				hasUserChosenPeriod = true;
			}}
			onCadenceChange={(next) => {
				cadence = next;
				hasUserChosenCadence = true;
			}}
			lockLaunchCadence={false}
			{disableOneTimeDeals}
			{ctaHref}
			showCadenceToggle={false}
			sectionTitle="Compare one-time launch deals"
			compareSectionId="pricing-compare-launches"
		/>
	{/if}
	{#if isCombinedView && subscriptionVm}
		<PublicPricingCompareSection
			plans={subscriptionVm.plans}
			compareSections={subscriptionVm.compareSections}
			pricingKind={subscriptionVm.pricingKind}
			cadence={effectiveCadence}
			period={effectivePeriod}
			onPeriodChange={(next) => {
				period = next;
				hasUserChosenPeriod = true;
			}}
			onCadenceChange={(next) => {
				cadence = next;
				hasUserChosenCadence = true;
			}}
			lockLaunchCadence={false}
			{disableOneTimeDeals}
			{ctaHref}
			sectionTitle="Compare workspace subscriptions"
			class={launchVm ? 'mt-16' : undefined}
		/>
	{:else if isLaunchOnlyView && launchVm}
		<PublicPricingCompareSection
			plans={launchVm.plans}
			compareSections={launchVm.compareSections}
			pricingKind={launchVm.pricingKind}
			cadence={effectiveCadence}
			period={effectivePeriod}
			onPeriodChange={(next) => {
				period = next;
				hasUserChosenPeriod = true;
			}}
			onCadenceChange={(next) => {
				cadence = next;
				hasUserChosenCadence = true;
			}}
			lockLaunchCadence={false}
			{disableOneTimeDeals}
			{ctaHref}
		/>
	{:else if subscriptionVm}
		<PublicPricingCompareSection
			plans={subscriptionVm.plans}
			compareSections={subscriptionVm.compareSections}
			pricingKind={subscriptionVm.pricingKind}
			cadence={effectiveCadence}
			period={effectivePeriod}
			onPeriodChange={(next) => {
				period = next;
				hasUserChosenPeriod = true;
				cadence = next;
				hasUserChosenCadence = true;
			}}
			onCadenceChange={(next) => {
				cadence = next;
				hasUserChosenCadence = true;
			}}
			lockLaunchCadence={false}
			{disableOneTimeDeals}
			{ctaHref}
		/>
	{/if}

	<div class="container mx-auto px-4">
		<PublicPricingFaqSections sections={publicFaqSectionsVm} heroTheme={faqHeroTheme} />

		<AccentSplitCtaBanner
			title={pricingHubDocsBanner.title}
			description={pricingHubDocsBanner.description}
			ctaText={pricingHubDocsBanner.ctaText}
			ctaHref={pricingHubDocsBanner.docsPath}
		/>

		<CenteredDarkCtaBanner
			title={CENTERED_DARK_CTA_BANNER_TITLE}
			description={CENTERED_DARK_CTA_BANNER_DESCRIPTION}
			ctaText={PUBLIC_BANNER_CTA_TEXT}
			ctaHref={signUpPath}
			sectionClass="pb-16 sm:pb-20"
		/>
	</div>
</SectionOuterContainer>