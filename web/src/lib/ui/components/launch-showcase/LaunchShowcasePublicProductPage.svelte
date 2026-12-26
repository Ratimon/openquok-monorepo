<script lang="ts">
	import { browser } from '$app/environment';

	import type { PublicLaunchProductPostGroupCommunityBindingViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
	import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
	import {
		PUBLIC_LAUNCH_PRODUCT_PAGE_TABS,
		type PublicLaunchProductPageTabId
	} from '$lib/launch-showcase/constants/publicLaunchProductPageTabs';
	import type {
		LaunchShowcaseProductPageViewModel,
		LaunchShowcaseProductReviewsPageViewModel,
		LaunchShowcaseProductUpdatesPageViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import {
		buildLaunchProductFaqSectionTitle
	} from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';
	import {
		measureScrollSpyActivationLinePx,
		resolveActiveTabFromHeadingTops
	} from '$lib/launch-showcase/utils/product/publicLaunchProductPageScrollSpy';

	import LaunchShowcaseProductRichText from '$lib/ui/components/launch-showcase/LaunchShowcaseProductRichText.svelte';
	import LaunchShowcasePublicProductGalleryLightbox from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductGalleryLightbox.svelte';
	import LaunchShowcasePublicProductMediaHero from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductMediaHero.svelte';
	import LaunchShowcasePublicProductPostGroupsSection from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductPostGroupsSection.svelte';
	import LaunchShowcasePublicProductPricingSection from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductPricingSection.svelte';
	import LaunchShowcasePublicProductReviewsSection from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductReviewsSection.svelte';
	import LaunchShowcasePublicProductFaqSection from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductFaqSection.svelte';
	import LaunchShowcasePublicProductUpdatesSection from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductUpdatesSection.svelte';
	import LaunchShowcasePublicProductScrollDock from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductScrollDock.svelte';
	import LaunchShowcasePublicProductSidebar from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductSidebar.svelte';
	import LaunchShowcasePublicProductSocialSection from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductSocialSection.svelte';
	import LaunchShowcasePublicProductVisitCta from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductVisitCta.svelte';
	import PublicOpportunitiesHubBreadcrumb from '$lib/ui/templates/public-hub/PublicOpportunitiesHubBreadcrumb.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		productVm: LaunchShowcaseProductPageViewModel;
		productReviewsVm?: LaunchShowcaseProductReviewsPageViewModel | null;
		productUpdatesVm?: LaunchShowcaseProductUpdatesPageViewModel | null;
		submitHref: string;
		showInternalBadges: boolean;
		showPostGroupCommunity: boolean;
		isLoggedIn: boolean;
		postGroupCommunityById: Record<string, PublicLaunchProductPostGroupCommunityBindingViewModel>;
		signInReturnPath?: string;
	};

	let {
		productVm,
		productReviewsVm = null,
		productUpdatesVm = null,
		submitHref,
		showInternalBadges,
		showPostGroupCommunity,
		isLoggedIn,
		postGroupCommunityById,
		signInReturnPath = ''
	}: Props = $props();

	let profile = $derived(productVm.profile);
	let activeTab = $state<PublicLaunchProductPageTabId>('overview');

	let overviewSectionEl = $state<HTMLElement | null>(null);
	let pricingSectionEl = $state<HTMLElement | null>(null);
	let reviewsSectionEl = $state<HTMLElement | null>(null);
	let updatesSectionEl = $state<HTMLElement | null>(null);
	let faqSectionEl = $state<HTMLElement | null>(null);
	let sellSectionEl = $state<HTMLElement | null>(null);
	let postsSectionEl = $state<HTMLElement | null>(null);
	let overviewHeadingEl = $state<HTMLElement | null>(null);
	let pricingHeadingEl = $state<HTMLElement | null>(null);
	let reviewsHeadingEl = $state<HTMLElement | null>(null);
	let updatesHeadingEl = $state<HTMLElement | null>(null);
	let faqHeadingEl = $state<HTMLElement | null>(null);
	let sellHeadingEl = $state<HTMLElement | null>(null);
	let postsHeadingEl = $state<HTMLElement | null>(null);

	const showCommunityFeedSections = $derived(
		productVm.status === 'approved' && !productVm.isSharePreview
	);

	const updatesTabCount = $derived(productUpdatesVm?.totalCount ?? 0);

	const visiblePageTabs = $derived(
		PUBLIC_LAUNCH_PRODUCT_PAGE_TABS.filter(
			(tab) =>
				(tab.id !== 'reviews' && tab.id !== 'updates' && tab.id !== 'faq') ||
				showCommunityFeedSections
		).map((tab) => {
			if (tab.id === 'updates' && updatesTabCount > 0) {
				return { ...tab, label: `Updates (${updatesTabCount})` };
			}
			return tab;
		})
	);

	const sectionElByTab: Record<PublicLaunchProductPageTabId, () => HTMLElement | null> = {
		overview: () => overviewSectionEl,
		pricing: () => pricingSectionEl,
		reviews: () => reviewsSectionEl,
		updates: () => updatesSectionEl,
		faq: () => faqSectionEl,
		sell: () => sellSectionEl,
		posts: () => postsSectionEl
	};

	const sectionHeadingElByTab: Record<PublicLaunchProductPageTabId, () => HTMLElement | null> = {
		overview: () => overviewHeadingEl,
		pricing: () => pricingHeadingEl,
		reviews: () => reviewsHeadingEl,
		updates: () => updatesHeadingEl,
		faq: () => faqHeadingEl,
		sell: () => sellHeadingEl,
		posts: () => postsHeadingEl
	};

	const primaryPostGroup = $derived(
		productVm.postGroups.find((group) => group.onChart) ?? productVm.postGroups[0] ?? null
	);
	const sidebarCommunityBinding = $derived(
		primaryPostGroup ? (postGroupCommunityById[primaryPostGroup.id] ?? null) : null
	);
	const leadPost = $derived(primaryPostGroup?.posts[0] ?? productVm.postGroups[0]?.posts[0] ?? null);

	function formatUsd(value: number | null): string {
		if (value == null) return '—';
		return new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency: 'USD',
			maximumFractionDigits: 0
		}).format(value);
	}

	let galleryLightboxOpen = $state(false);
	let galleryLightboxIndex = $state(0);
	let inlineTabDockEl = $state<HTMLElement | null>(null);
	let stickyTabNavShellEl = $state<HTMLElement | null>(null);
	let stickyTabNavEl = $state<HTMLElement | null>(null);
	let stickyTabNavVisible = $state(false);

	function releaseFocusFromStickyNavShell(): void {
		if (!browser || !stickyTabNavShellEl) return;
		const active = document.activeElement;
		if (active instanceof HTMLElement && stickyTabNavShellEl.contains(active)) {
			active.blur();
		}
	}

	let scrollSpySuppressedUntil = 0;

	/** Clearance for fixed site header (`top-20` / `sm:top-24`). */
	const SITE_HEADER_CLEARANCE_PX = 96;

	const tabOrder = $derived(
		visiblePageTabs.map((tab) => tab.id) as PublicLaunchProductPageTabId[]
	);

	function readHeadingMetrics(): {
		id: PublicLaunchProductPageTabId;
		topPx: number;
	}[] {
		return tabOrder
			.map((id) => {
				const el = sectionHeadingElByTab[id]();
				if (!el) return null;
				return { id, topPx: el.getBoundingClientRect().top };
			})
			.filter(
				(entry): entry is { id: PublicLaunchProductPageTabId; topPx: number } => entry != null
			);
	}

	function resolveActiveTabFromScroll(): PublicLaunchProductPageTabId {
		const activationLine = measureScrollSpyActivationLinePx({
			stickyNavVisible: stickyTabNavVisible,
			stickyNavBottomPx: stickyTabNavEl?.getBoundingClientRect().bottom,
			inlineTabDockBottomPx: inlineTabDockEl?.getBoundingClientRect().bottom
		});
		return resolveActiveTabFromHeadingTops(tabOrder, readHeadingMetrics(), activationLine);
	}

	function updateStickyNavVisibility(): void {
		const wasVisible = stickyTabNavVisible;
		if (!inlineTabDockEl) {
			stickyTabNavVisible = window.scrollY > SITE_HEADER_CLEARANCE_PX;
		} else {
			const { top, bottom } = inlineTabDockEl.getBoundingClientRect();
			stickyTabNavVisible = bottom <= SITE_HEADER_CLEARANCE_PX || top < SITE_HEADER_CLEARANCE_PX;
		}
		if (wasVisible && !stickyTabNavVisible) {
			releaseFocusFromStickyNavShell();
		}
	}

	function syncActiveTabFromScroll(): void {
		updateStickyNavVisibility();
		if (performance.now() < scrollSpySuppressedUntil) return;
		activeTab = resolveActiveTabFromScroll();
	}

	function scrollToTab(tab: PublicLaunchProductPageTabId): void {
		activeTab = tab;
		scrollSpySuppressedUntil = performance.now() + 800;
		sectionElByTab[tab]()?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	$effect(() => {
		if (!browser) return;

		void overviewSectionEl;
		void pricingSectionEl;
		void reviewsSectionEl;
		void updatesSectionEl;
		void faqSectionEl;
		void sellSectionEl;
		void postsSectionEl;
		void overviewHeadingEl;
		void pricingHeadingEl;
		void reviewsHeadingEl;
		void updatesHeadingEl;
		void faqHeadingEl;
		void sellHeadingEl;
		void postsHeadingEl;
		void stickyTabNavVisible;
		void inlineTabDockEl;
		void stickyTabNavEl;

		const sectionEls = [
			overviewSectionEl,
			postsSectionEl,
			pricingSectionEl,
			reviewsSectionEl,
			updatesSectionEl,
			faqSectionEl,
			sellSectionEl,
			overviewHeadingEl,
			pricingHeadingEl,
			reviewsHeadingEl,
			updatesHeadingEl,
			faqHeadingEl,
			sellHeadingEl,
			postsHeadingEl
		].filter((el): el is HTMLElement => el != null);

		let rafId = 0;
		const scheduleSync = (): void => {
			cancelAnimationFrame(rafId);
			rafId = requestAnimationFrame(syncActiveTabFromScroll);
		};

		const onScroll = (): void => {
			scheduleSync();
		};

		window.addEventListener('scroll', onScroll, { passive: true });
		document.addEventListener('scroll', onScroll, { passive: true, capture: true });
		window.addEventListener('resize', scheduleSync, { passive: true });

		let sectionObserver: IntersectionObserver | undefined;
		const connectSectionObserver = (): void => {
			sectionObserver?.disconnect();
			if (sectionEls.length === 0) return;

			const activationLine = measureScrollSpyActivationLinePx({
				stickyNavVisible: stickyTabNavVisible,
				stickyNavBottomPx: stickyTabNavEl?.getBoundingClientRect().bottom,
				inlineTabDockBottomPx: inlineTabDockEl?.getBoundingClientRect().bottom
			});

			sectionObserver = new IntersectionObserver(() => scheduleSync(), {
				root: null,
				threshold: [0, 0.1, 0.25, 0.5, 1],
				rootMargin: `-${Math.ceil(activationLine)}px 0px -55% 0px`
			});

			for (const el of sectionEls) {
				sectionObserver.observe(el);
			}
		};

		const resizeObserver =
			typeof ResizeObserver !== 'undefined'
				? new ResizeObserver(() => {
						connectSectionObserver();
						scheduleSync();
					})
				: null;
		if (inlineTabDockEl) resizeObserver?.observe(inlineTabDockEl);
		if (stickyTabNavEl) resizeObserver?.observe(stickyTabNavEl);
		for (const el of sectionEls) resizeObserver?.observe(el);

		connectSectionObserver();
		scheduleSync();

		return () => {
			window.removeEventListener('scroll', onScroll);
			document.removeEventListener('scroll', onScroll, { capture: true });
			window.removeEventListener('resize', scheduleSync);
			sectionObserver?.disconnect();
			resizeObserver?.disconnect();
			cancelAnimationFrame(rafId);
		};
	});

	$effect(() => {
		if (!browser) return;
		void stickyTabNavVisible;
		void stickyTabNavEl;
		queueMicrotask(syncActiveTabFromScroll);
	});

	function openGalleryAt(index: number): void {
		const urls = productVm.profile.galleryUrls;
		if (!urls?.length) return;
		galleryLightboxIndex = Math.min(Math.max(0, index), urls.length - 1);
		queueMicrotask(() => {
			galleryLightboxOpen = true;
		});
	}
</script>

<div class="mx-auto max-w-7xl px-4 py-8 md:py-12">
	<PublicOpportunitiesHubBreadcrumb
		kind="products"
		variant="site"
		siteLabel={profile.name}
		class="mb-6"
	/>

	{#if productVm.isSharePreview}
		<div
			class="mb-6 rounded-lg border border-warning/40 bg-warning/15 px-4 py-3 text-sm text-base-content"
			role="status"
		>
			Preview — not on the chart yet. This link is private and not indexed until the listing is
			approved.
		</div>
	{:else if productVm.isOwnerPreview}
		<div
			class="mb-6 rounded-lg border border-warning/40 bg-warning/15 px-4 py-3 text-sm text-base-content"
			role="status"
		>
			Owner preview — this page is not public until admin approval.
		</div>
	{/if}

	<div
		class="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,20rem)] lg:gap-x-10 lg:gap-y-6"
	>
		<div class="min-w-0 lg:col-start-1 lg:row-start-1">
			<header class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div class="flex min-w-0 flex-1 items-start gap-4">
					{#if profile.logoUrl}
						<img
							src={profile.logoUrl}
							alt=""
							class="h-14 w-14 rounded-xl border border-base-300 bg-base-100 object-cover sm:h-16 sm:w-16"
							width="64"
							height="64"
						/>
					{/if}
					<div class="min-w-0 flex-1">
						<h1 class="text-2xl font-bold tracking-tight text-base-content sm:text-3xl md:text-4xl">
							{profile.name}
						</h1>
						{#if profile.tagline}
							<p class="mt-1 text-base text-base-content/80 sm:text-lg">{profile.tagline}</p>
						{/if}
						{#if showInternalBadges || profile.pricingLabel}
							<div class="mt-3 flex flex-wrap items-center gap-2 text-sm">
								{#if showInternalBadges}
									<span class="badge badge-ghost capitalize">{productVm.launchSku} launch</span>
									<span class="badge badge-ghost capitalize">{productVm.status}</span>
								{/if}
								{#if profile.pricingLabel}
									<span class="text-base-content/70">{profile.pricingLabel}</span>
								{/if}
							</div>
						{/if}
					</div>
				</div>
				{#if profile.websiteUrl && !stickyTabNavVisible}
					<LaunchShowcasePublicProductVisitCta
						href={profile.websiteUrl}
						websiteFollow={productVm.websiteFollow}
						class="w-full sm:mt-1 sm:w-auto sm:self-start"
					/>
				{/if}
			</header>

			<div class="mt-6 min-w-0 max-w-full">
				<LaunchShowcasePublicProductMediaHero
					galleryUrls={profile.galleryUrls}
					{leadPost}
					launchVideoUrl={profile.launchVideoUrl}
					productName={profile.name}
					openGalleryAtIndex={openGalleryAt}
				/>
			</div>

			<div
				bind:this={inlineTabDockEl}
				class="scroll-mt-36 mt-8 border-b border-base-300/70 pb-3"
			>
				<LaunchShowcasePublicProductScrollDock
					variant="inline"
					tabs={visiblePageTabs}
					{activeTab}
					onSelect={scrollToTab}
				/>
			</div>

			<section
				id="product-overview"
				bind:this={overviewSectionEl}
				class="scroll-mt-40"
				aria-labelledby="product-overview-heading"
			>
				<h2
					id="product-overview-heading"
					bind:this={overviewHeadingEl}
					class="text-xl font-semibold text-base-content"
				>
					Overview
				</h2>
				{#if profile.description?.trim()}
					<LaunchShowcaseProductRichText
						html={profile.description}
						class="prose prose-neutral mt-4 max-w-none text-base-content"
					/>
				{:else}
					<p class="mt-4 text-sm text-base-content/65">No description published yet.</p>
				{/if}
				<LaunchShowcasePublicProductSocialSection {productVm} />
			</section>

			<section
				id="product-posts"
				bind:this={postsSectionEl}
				class="scroll-mt-40 mt-12"
				aria-labelledby="product-posts-heading"
			>
				<h2
					id="product-posts-heading"
					bind:this={postsHeadingEl}
					class="text-xl font-semibold text-base-content"
				>
					All Posts
				</h2>
				<LaunchShowcasePublicProductPostGroupsSection
					listingSlug={productVm.slug}
					productName={profile.name}
					postGroups={productVm.postGroups}
					{postGroupCommunityById}
					{showPostGroupCommunity}
				/>
			</section>

			<section
				id="product-pricing"
				bind:this={pricingSectionEl}
				class="scroll-mt-40 mt-12"
				aria-labelledby="product-pricing-heading"
			>
				<h2
					id="product-pricing-heading"
					bind:this={pricingHeadingEl}
					class="text-xl font-semibold text-base-content"
				>
					{profile.name} pricing
				</h2>
				<LaunchShowcasePublicProductPricingSection productName={profile.name} {profile} />
			</section>

			{#if showCommunityFeedSections}
				<section
					id="product-reviews"
					bind:this={reviewsSectionEl}
					class="scroll-mt-40 mt-12"
					aria-labelledby="product-reviews-heading"
				>
					<h2
						id="product-reviews-heading"
						bind:this={reviewsHeadingEl}
						class="text-xl font-semibold text-base-content"
					>
						What users say
					</h2>
					<LaunchShowcasePublicProductReviewsSection
						productName={profile.name}
						productLogoUrl={profile.logoUrl}
						listingSlug={productVm.slug}
						initialReviewsPageVm={productReviewsVm}
						{isLoggedIn}
						signInReturnPath={signInReturnPath}
					/>
				</section>

				<section
					id="product-updates"
					bind:this={updatesSectionEl}
					class="scroll-mt-40 mt-12"
					aria-labelledby="product-updates-heading"
				>
					<h2
						id="product-updates-heading"
						bind:this={updatesHeadingEl}
						class="text-xl font-semibold text-base-content"
					>
						Updates
					</h2>
					<LaunchShowcasePublicProductUpdatesSection
						productName={profile.name}
						listingSlug={productVm.slug}
						initialUpdatesPageVm={productUpdatesVm}
						{isLoggedIn}
						signInReturnPath={signInReturnPath}
					/>
				</section>

				<section
					id="product-faq"
					bind:this={faqSectionEl}
					class="scroll-mt-40 mt-12"
					aria-labelledby="product-faq-heading"
				>
					<h2
						id="product-faq-heading"
						bind:this={faqHeadingEl}
						class="text-xl font-semibold text-base-content"
					>
						{buildLaunchProductFaqSectionTitle(profile.name)}
					</h2>
					<LaunchShowcasePublicProductFaqSection {productVm} {productReviewsVm} />
				</section>
			{/if}

			<section
				id="product-sell"
				bind:this={sellSectionEl}
				class="scroll-mt-40 mt-12"
				aria-labelledby="product-sell-heading"
			>
				<h2
					id="product-sell-heading"
					bind:this={sellHeadingEl}
					class="text-xl font-semibold text-base-content"
				>
					Sell
				</h2>
				{#if profile.acquisitionListed}
					<dl class="mt-4 space-y-3 text-sm">
						<div>
							<dt class="font-medium text-base-content/70">Listed for acquisition</dt>
							<dd class="mt-1 text-base-content">Yes</dd>
						</div>
						<div>
							<dt class="font-medium text-base-content/70">Asking price</dt>
							<dd class="mt-1 text-base-content">{formatUsd(profile.askingPriceUsd)}</dd>
						</div>
						{#if profile.sellingReason?.trim()}
							<div>
								<dt class="font-medium text-base-content/70">Reason for selling</dt>
								<dd class="mt-1 whitespace-pre-wrap text-base-content">{profile.sellingReason}</dd>
							</div>
						{/if}
					</dl>
				{:else}
					<p class="mt-3 text-sm text-base-content/65">Not listed for acquisition.</p>
				{/if}
			</section>

			<p class="mt-12 text-center text-sm text-base-content/70 lg:text-left">
				<a href={submitHref} class="link link-neutral font-medium">
					{PUBLIC_LAUNCH_PRODUCTS_HUB.productDetailSubmitCtaLinkLabel}
				</a>
				{PUBLIC_LAUNCH_PRODUCTS_HUB.productDetailSubmitCtaSuffix}
			</p>
		</div>

		<LaunchShowcasePublicProductSidebar
			class={cn(
				'order-2 lg:z-30 lg:order-none lg:col-start-2 lg:row-start-1 lg:self-start',
				stickyTabNavVisible && 'lg:top-[9.75rem] lg:max-h-[calc(100vh-9.75rem)]'
			)}
			{productVm}
			{isLoggedIn}
			{showPostGroupCommunity}
			sidebarCommunityBinding={sidebarCommunityBinding}
		/>
	</div>

	<div
		bind:this={stickyTabNavShellEl}
		class={stickyTabNavVisible
			? 'pointer-events-auto opacity-100'
			: 'pointer-events-none opacity-0'}
		inert={stickyTabNavVisible ? undefined : true}
	>
		<div
			class="pointer-events-none fixed inset-x-0 top-20 z-40 sm:top-24"
			role="region"
			aria-label="Product section navigation"
		>
			<div
				class="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,20rem)] lg:gap-x-10 lg:gap-y-0"
			>
				<div
					bind:this={stickyTabNavEl}
					class="pointer-events-auto border-b border-base-300/80 bg-base-100/95 shadow-sm backdrop-blur-md"
				>
					<LaunchShowcasePublicProductScrollDock
						variant="sticky"
						tabs={visiblePageTabs}
						{activeTab}
						productName={profile.name}
						logoUrl={profile.logoUrl}
						websiteUrl={profile.websiteUrl}
						websiteFollow={productVm.websiteFollow}
						class="min-w-0"
						onSelect={scrollToTab}
					/>
				</div>
				<div class="hidden min-w-0 lg:block" aria-hidden="true"></div>
			</div>
		</div>
	</div>

	<LaunchShowcasePublicProductGalleryLightbox
		bind:open={galleryLightboxOpen}
		urls={profile.galleryUrls}
		initialIndex={galleryLightboxIndex}
		productName={profile.name}
	/>
</div>