<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	import type { LaunchShowcaseChartRowViewModel, SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
	import { buildSocialChartFiltersUrl } from '$lib/launch-showcase/utils/chart/buildSocialChartHubUrl';
	import { getRootPathPublicCharts } from '$lib/area-public/constants/getRootPathPublicCharts';
	import {
		SOCIAL_CHART_FULL_PAGE_HERO_TITLE,
		SOCIAL_CHART_HOME_HERO_SEARCH_PLACEHOLDER
	} from '$lib/launch-showcase/constants/socialChartHomeCopy';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { route } from '$lib/utils/path';

	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';
	import PublicSocialChartFullPageBreadcrumb from '$lib/ui/templates/launch-showcase/PublicSocialChartFullPageBreadcrumb.svelte';
	import PublicSocialChartFilters from '$lib/ui/templates/launch-showcase/PublicSocialChartFilters.svelte';
	import PublicSocialChartRowCard from '$lib/ui/templates/launch-showcase/PublicSocialChartRowCard.svelte';
	import {
		SOCIAL_CHART_AUTO_SUBMIT_BANNER,
		SOCIAL_CHART_BANNER_COMPARE_ROW_ICON_LIMIT,
		SOCIAL_CHART_SCHEDULER_BANNER
	} from '$lib/launch-showcase/constants/socialChartHubBanners';
	import StackedCompareRowCtaBanner from '$lib/ui/templates/banners/StackedCompareRowCtaBanner.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';

	type Props = {
		rows: LaunchShowcaseChartRowViewModel[];
		filters: SocialChartHubFilters;
		isLoggedIn?: boolean;
	};

	let { rows, filters, isLoggedIn = false }: Props = $props();

	$effect(() => {
		if (isLoggedIn) {
			void workspaceSettingsPresenter.load({ includeTeam: false });
		}
	});

	const workspaceOrganizationId = $derived(
		isLoggedIn ? (workspaceSettingsPresenter.currentWorkspaceId ?? null) : null
	);

	let searchDraft = $state('');

	$effect(() => {
		searchDraft = filters.search;
	});

	const chartsPath = route(getRootPathPublicCharts());

	function applyFilters(next: SocialChartHubFilters) {
		goto(
			hostedMarketingHref(
				buildSocialChartFiltersUrl(chartsPath, next, { includeTab: true }),
				page.url.origin
			)
		);
	}

	function onSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		applyFilters({ ...filters, search: searchDraft.trim() });
	}

	const schedulerBannerHref = $derived(
		hostedMarketingHref(SOCIAL_CHART_SCHEDULER_BANNER.ctaHref, page.url.origin)
	);
	const autoSubmitBannerHref = $derived(
		hostedMarketingHref(SOCIAL_CHART_AUTO_SUBMIT_BANNER.ctaHref, page.url.origin)
	);
</script>

<section class="border-b border-base-300/70 bg-base-100" aria-labelledby="charts-page-heading">
	<div class="mx-auto w-full max-w-4xl px-4 py-10 text-center sm:px-6 sm:py-12">
		<div class="mx-auto flex max-w-3xl flex-col items-center gap-4">
			<PublicSocialChartFullPageBreadcrumb />
			<PublicHeroTitle
				title={SOCIAL_CHART_FULL_PAGE_HERO_TITLE}
				headingId="charts-page-heading"
				marketingStackedLines
				class="mx-auto text-center"
			/>
		</div>

		<form class="mx-auto mt-8 max-w-xl space-y-4 text-left" onsubmit={onSearchSubmit}>
			<label class="sr-only" for="charts-page-search">Search chart</label>
			<div class="join w-full shadow-sm">
				<input
					id="charts-page-search"
					type="search"
					class="input input-bordered join-item w-full min-w-0"
					placeholder={SOCIAL_CHART_HOME_HERO_SEARCH_PLACEHOLDER}
					bind:value={searchDraft}
					autocomplete="off"
				/>
				<button type="submit" class="btn btn-primary join-item shrink-0">Search</button>
			</div>

			<div class="mx-auto max-w-2xl">
				<PublicSocialChartFilters
					{filters}
					showTabs={true}
					onchange={applyFilters}
					class="items-center [&>div]:justify-center"
				/>
			</div>
		</form>
	</div>
</section>

<section class="bg-base-200/30 py-8 sm:py-10" aria-label="Chart results">
	<div class="mx-auto w-full max-w-7xl px-4 sm:px-6">
		<div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-6 xl:gap-8">
			<div class="min-w-0 lg:col-span-9">
				<div class="flex flex-col gap-4">
					{#if rows.length === 0}
						<p
							class="rounded-xl border border-dashed border-base-300 bg-base-100 px-4 py-10 text-center text-sm text-base-content/65"
						>
							No rows match this tab and filter. Try another window or platform.
						</p>
					{:else}
						{#each rows as row (row.postGroupId)}
							<PublicSocialChartRowCard
								{row}
								variant="table"
								{isLoggedIn}
								{workspaceOrganizationId}
							/>
						{/each}
					{/if}
				</div>
			</div>

			<div class="flex flex-col gap-4 lg:col-span-3">
				<StackedCompareRowCtaBanner
					title={SOCIAL_CHART_SCHEDULER_BANNER.title}
					description={SOCIAL_CHART_SCHEDULER_BANNER.description}
					ctaText={SOCIAL_CHART_SCHEDULER_BANNER.ctaText}
					ctaHref={schedulerBannerHref}
					compareRow={SOCIAL_CHART_SCHEDULER_BANNER.compareRow}
					iconLimit={SOCIAL_CHART_BANNER_COMPARE_ROW_ICON_LIMIT}
					headingId="social-chart-scheduler-banner-heading"
				/>
				<StackedCompareRowCtaBanner
					title={SOCIAL_CHART_AUTO_SUBMIT_BANNER.title}
					description={SOCIAL_CHART_AUTO_SUBMIT_BANNER.description}
					ctaText={SOCIAL_CHART_AUTO_SUBMIT_BANNER.ctaText}
					ctaHref={autoSubmitBannerHref}
					compareRow={SOCIAL_CHART_AUTO_SUBMIT_BANNER.compareRow}
					iconLimit={SOCIAL_CHART_BANNER_COMPARE_ROW_ICON_LIMIT}
					headingId="social-chart-auto-submit-banner-heading"
				/>
			</div>
		</div>
	</div>
</section>