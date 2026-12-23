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
	import PublicSocialChartRowCard from '$lib/ui/templates/launch-showcase/PublicSocialChartRowCard.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	type Props = {
		rows: LaunchShowcaseChartRowViewModel[];
		filters: SocialChartHubFilters;
	};

	let { rows, filters }: Props = $props();

	const fullChartHref = $derived(
		hostedMarketingHref(buildSocialChartHubPath(filters), page.url.origin)
	);
</script>

<section class="py-10 sm:py-12" aria-labelledby="social-chart-top-three-heading">
	<div class="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<PublicLandingSectionHeading
				title={SOCIAL_CHART_TOP_THREE_HEADING}
				headingId="social-chart-top-three-heading"
				headingLevel="h2"
				gradientMode="segment"
			/>
			<InternalLink href={fullChartHref} class="btn btn-outline btn-sm">
				{SOCIAL_CHART_SEE_FULL_CHART_LABEL}
			</InternalLink>
		</div>

		{#if rows.length === 0}
			<p class="rounded-xl border border-dashed border-base-300 bg-base-200/40 px-4 py-8 text-center text-sm text-base-content/65">
				No listed posts yet. Rankings appear when approved launches publish through OpenQuok or
				imported native posts.
			</p>
		{:else}
			<div class="grid gap-4 lg:grid-cols-3">
				{#each rows as row (row.postGroupId)}
					<PublicSocialChartRowCard {row} variant="podium" />
				{/each}
			</div>
		{/if}
	</div>
</section>