<script lang="ts">
	import { page } from '$app/state';

	import { getRootPathPublicCharts } from '$lib/area-public/constants/getRootPathPublicCharts';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
	import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
	import {
		SOCIAL_CHART_HOME_LEFT_NAV_TITLE,
		SOCIAL_CHART_HOME_LEFT_SIGNIN_BODY,
		SOCIAL_CHART_HOME_LEFT_SIGNIN_TITLE,
		SOCIAL_CHART_HOME_LEFT_SUBMIT_BODY,
		SOCIAL_CHART_HOME_LEFT_SUBMIT_TITLE,
		SOCIAL_CHART_SEE_FULL_CHART_LABEL
	} from '$lib/launch-showcase/constants/socialChartHomeCopy';
	import {
		SOCIAL_CHART_PLATFORM_OPTIONS,
		SOCIAL_CHART_WINDOW_OPTIONS
	} from '$lib/launch-showcase/constants/socialChartPlatforms';
	import type { SocialChartHubFilters } from '$lib/launch-showcase/launch-showcase.types';
	import { buildSocialChartHubPath } from '$lib/launch-showcase/utils/chart/buildSocialChartHubUrl';
	import { getRootPathSignin, getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { route } from '$lib/utils/path';

	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	type Props = {
		filters: SocialChartHubFilters;
		isLoggedIn: boolean;
	};

	let { filters, isLoggedIn }: Props = $props();

	const platformLabel = $derived(
		SOCIAL_CHART_PLATFORM_OPTIONS.find((o) => o.id === filters.platform)?.label ?? 'All platforms'
	);
	const windowLabel = $derived(
		SOCIAL_CHART_WINDOW_OPTIONS.find((o) => o.days === filters.windowDays)?.label ?? '7 days'
	);

	const fullChartHref = $derived(
		hostedMarketingHref(buildSocialChartHubPath(filters), page.url.origin)
	);
	const allProductsHref = $derived(
		hostedMarketingHref(route(getRootPathPublicProducts()), page.url.origin)
	);
	const submitHref = $derived(hostedMarketingHref(route(getRootPathPublicSubmit()), page.url.origin));
	const signInHref = $derived(hostedMarketingHref(route(getRootPathSignin()), page.url.origin));
	const signUpHref = $derived(hostedMarketingHref(route(getRootPathSignup()), page.url.origin));
</script>

<aside class="flex flex-col gap-4" aria-label="Chart shortcuts">
	<div class="rounded-2xl border border-base-300/80 bg-base-100 p-4 shadow-sm">
		<h2 class="text-sm font-semibold text-base-content">{SOCIAL_CHART_HOME_LEFT_NAV_TITLE}</h2>
		<p class="mt-1 text-xs text-base-content/60">
			{platformLabel} · {windowLabel}
		</p>
		<ul class="mt-3 space-y-2 text-sm">
			<li>
				<InternalLink href={fullChartHref} class="font-medium text-primary hover:underline">
					{SOCIAL_CHART_SEE_FULL_CHART_LABEL}
				</InternalLink>
			</li>
			<li>
				<InternalLink
					href={hostedMarketingHref(route(getRootPathPublicCharts()), page.url.origin)}
					class="font-medium text-primary hover:underline"
				>
					All chart tabs
				</InternalLink>
			</li>
			<li>
				<InternalLink href={allProductsHref} class="font-medium text-primary hover:underline">
					{PUBLIC_LAUNCH_PRODUCTS_HUB.subtitle}
				</InternalLink>
			</li>
			<li>
				<InternalLink href={submitHref} class="font-medium text-primary hover:underline">
					Submit hub
				</InternalLink>
			</li>
		</ul>
	</div>

	<div class="rounded-2xl border border-base-300/80 bg-base-100 p-4 shadow-sm">
		<h2 class="text-sm font-semibold text-base-content">{SOCIAL_CHART_HOME_LEFT_SUBMIT_TITLE}</h2>
		<p class="mt-2 text-xs leading-relaxed text-base-content/65">
			{SOCIAL_CHART_HOME_LEFT_SUBMIT_BODY}
		</p>
		<InternalLink href={submitHref} class="btn btn-outline btn-sm mt-3 w-full">
			Submit a launch
		</InternalLink>
	</div>

	{#if !isLoggedIn}
		<div class="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-4">
			<h2 class="text-sm font-semibold text-base-content">{SOCIAL_CHART_HOME_LEFT_SIGNIN_TITLE}</h2>
			<p class="mt-2 text-xs leading-relaxed text-base-content/65">
				{SOCIAL_CHART_HOME_LEFT_SIGNIN_BODY}
			</p>
			<div class="mt-3 flex flex-col gap-2 sm:flex-row lg:flex-col">
				<InternalLink href={signUpHref} class="btn btn-primary btn-sm flex-1">
					Sign up
				</InternalLink>
				<InternalLink href={signInHref} class="btn btn-ghost btn-sm flex-1">
					Sign in
				</InternalLink>
			</div>
		</div>
	{/if}
</aside>