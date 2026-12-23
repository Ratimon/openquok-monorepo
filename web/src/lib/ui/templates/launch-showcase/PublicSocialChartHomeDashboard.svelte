<script lang="ts">
	import { page } from '$app/state';

	import {
		SOCIAL_CHART_SEE_FULL_CHART_LABEL,
		SOCIAL_CHART_TOP_THREE_HEADING
	} from '$lib/launch-showcase/constants/socialChartHomeCopy';
	import type { LaunchShowcaseChartRowViewModel, SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
	import { buildSocialChartHubPath } from '$lib/launch-showcase/utils/chart/buildSocialChartHubUrl';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';

	import PublicLandingSectionHeading from '$lib/ui/templates/titles/PublicLandingSectionHeading.svelte';
	import PublicSocialChartHomeLeftAside from '$lib/ui/templates/launch-showcase/PublicSocialChartHomeLeftAside.svelte';
	import PublicSocialChartRowCard from '$lib/ui/templates/launch-showcase/PublicSocialChartRowCard.svelte';
	import {
		SOCIAL_CHART_AUTO_SUBMIT_BANNER,
		SOCIAL_CHART_BANNER_COMPARE_ROW_ICON_LIMIT,
		SOCIAL_CHART_SCHEDULER_BANNER
	} from '$lib/launch-showcase/constants/socialChartHubBanners';
	import StackedCompareRowCtaBanner from '$lib/ui/templates/banners/StackedCompareRowCtaBanner.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';

	type Props = {
		rows: LaunchShowcaseChartRowViewModel[];
		filters: SocialChartHubFilters;
		isLoggedIn: boolean;
	};

	let { rows, filters, isLoggedIn }: Props = $props();

	$effect(() => {
		if (isLoggedIn) {
			void workspaceSettingsPresenter.load({ includeTeam: false });
		}
	});

	const workspaceOrganizationId = $derived(
		isLoggedIn ? (workspaceSettingsPresenter.currentWorkspaceId ?? null) : null
	);

	const fullChartHref = $derived(
		hostedMarketingHref(buildSocialChartHubPath(filters), page.url.origin)
	);
	const schedulerBannerHref = $derived(
		hostedMarketingHref(SOCIAL_CHART_SCHEDULER_BANNER.ctaHref, page.url.origin)
	);
	const autoSubmitBannerHref = $derived(
		hostedMarketingHref(SOCIAL_CHART_AUTO_SUBMIT_BANNER.ctaHref, page.url.origin)
	);
</script>

<section class="bg-base-200/30 py-10 sm:py-12" aria-labelledby="social-chart-top-three-heading">
	<div class="mx-auto w-full max-w-7xl px-4 sm:px-6">
		<div
			class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-6 xl:gap-8"
		>
			<div class="order-2 lg:order-1 lg:col-span-3">
				<PublicSocialChartHomeLeftAside {filters} {isLoggedIn} />
			</div>

			<div class="order-1 min-w-0 lg:order-2 lg:col-span-6">
				<div class="rounded-2xl border border-base-300/80 bg-base-100 p-4 shadow-sm sm:p-6">
					<div class="flex flex-wrap items-end justify-between gap-3">
						<PublicLandingSectionHeading
							title={SOCIAL_CHART_TOP_THREE_HEADING}
							headingId="social-chart-top-three-heading"
							headingLevel="h2"
							gradientMode="segment"
						/>
						<InternalLink href={fullChartHref} class="btn btn-outline btn-sm shrink-0">
							{SOCIAL_CHART_SEE_FULL_CHART_LABEL}
						</InternalLink>
					</div>

					<div class="mt-6 space-y-4">
						{#if rows.length === 0}
							<p
								class="rounded-xl border border-dashed border-base-300 bg-base-200/40 px-4 py-8 text-center text-sm text-base-content/65"
							>
								No listed posts yet. Rankings appear when approved launches publish through
								OpenQuok or imported native posts.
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
			</div>

			<div class="order-3 flex flex-col gap-4 lg:col-span-3">
				<StackedCompareRowCtaBanner
					title={SOCIAL_CHART_SCHEDULER_BANNER.title}
					description={SOCIAL_CHART_SCHEDULER_BANNER.description}
					ctaText={SOCIAL_CHART_SCHEDULER_BANNER.ctaText}
					ctaHref={schedulerBannerHref}
					compareRow={SOCIAL_CHART_SCHEDULER_BANNER.compareRow}
					iconLimit={SOCIAL_CHART_BANNER_COMPARE_ROW_ICON_LIMIT}
					headingId="social-chart-home-scheduler-banner-heading"
				/>
				<StackedCompareRowCtaBanner
					title={SOCIAL_CHART_AUTO_SUBMIT_BANNER.title}
					description={SOCIAL_CHART_AUTO_SUBMIT_BANNER.description}
					ctaText={SOCIAL_CHART_AUTO_SUBMIT_BANNER.ctaText}
					ctaHref={autoSubmitBannerHref}
					compareRow={SOCIAL_CHART_AUTO_SUBMIT_BANNER.compareRow}
					iconLimit={SOCIAL_CHART_BANNER_COMPARE_ROW_ICON_LIMIT}
					headingId="social-chart-home-auto-submit-banner-heading"
				/>
			</div>
		</div>
	</div>
</section>