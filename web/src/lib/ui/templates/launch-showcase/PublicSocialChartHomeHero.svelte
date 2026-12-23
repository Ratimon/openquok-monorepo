<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	import type { SocialChartHomeHeroVm } from '$lib/launch-showcase/constants/socialChartHomeCopy';
	import type { SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
	import {
		buildSocialChartFiltersUrl,
		buildSocialChartHubPath
	} from '$lib/launch-showcase/utils/chart/buildSocialChartHubUrl';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { route } from '$lib/utils/path';

	import PublicSocialChartFilters from '$lib/ui/templates/launch-showcase/PublicSocialChartFilters.svelte';
	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';

	type Props = {
		hero: SocialChartHomeHeroVm;
		filters: SocialChartHubFilters;
	};

	let { hero, filters }: Props = $props();

	let searchDraft = $state('');

	$effect(() => {
		searchDraft = filters.search;
	});

	const homePath = route('/');

	function applyPodiumFilters(next: SocialChartHubFilters) {
		const target = buildSocialChartFiltersUrl(homePath, next);
		goto(hostedMarketingHref(target, page.url.origin));
	}

	function onSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		const target = buildSocialChartHubPath({ ...filters, search: searchDraft.trim(), tab: 'top' });
		goto(hostedMarketingHref(target, page.url.origin));
	}
</script>

<section
	class="border-b border-base-300/70 bg-base-100"
	aria-labelledby="social-chart-hero-heading"
>
	<div class="mx-auto w-full max-w-4xl px-4 py-10 text-center sm:px-6 sm:py-14">
		<div class="mx-auto max-w-3xl space-y-4">
			<PublicHeroTitle
				title={hero.title}
				headingId="social-chart-hero-heading"
				marketingStackedLines
				class="mx-auto text-center"
			/>
			<p class="text-sm font-medium leading-relaxed text-base-content/80 sm:text-base">
				{hero.tagline}
			</p>
			<p class="text-sm leading-relaxed text-base-content/65">
				{hero.support}
			</p>
		</div>

		<form class="mx-auto mt-8 max-w-xl space-y-4 text-left" onsubmit={onSearchSubmit}>
			<label class="sr-only" for="social-chart-search">Search chart</label>
			<div class="join w-full shadow-sm">
				<input
					id="social-chart-search"
					type="search"
					class="input input-bordered join-item w-full min-w-0"
					placeholder={hero.searchPlaceholder}
					bind:value={searchDraft}
					autocomplete="off"
				/>
				<button type="submit" class="btn btn-primary join-item shrink-0"> Search </button>
			</div>

			<div class="mx-auto max-w-2xl">
				<PublicSocialChartFilters
					{filters}
					onchange={applyPodiumFilters}
					class="items-center [&>div]:justify-center"
				/>
			</div>
		</form>
	</div>
</section>