<script lang="ts">
	import type {
		LaunchShowcaseWorkspaceEntryViewModel,
		LaunchShowcaseWorkspaceSettingsViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { buildLaunchWorkspaceStatsRadialItems } from '$lib/launch-showcase/utils/product/launchWorkspaceStatsRadials';

	import { icons } from '$data/icons';
	import { getRootPathPublicProductDetail } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { route } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AccountStatsRadialGrid from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';

	type Props = {
		workspaceId: string | null;
		settings: LaunchShowcaseWorkspaceSettingsViewModel | null;
		entries?: readonly LaunchShowcaseWorkspaceEntryViewModel[];
		/** Launch tab on billing (Standard / Premium / credits). */
		launchesHref: string;
		/** Scheduler tab on billing (subscription that unlocks leaderboard listing from calendar). */
		schedulerBillingHref: string;
		marketingOrigin: string;
	};

	let {
		workspaceId,
		settings,
		entries = [],
		launchesHref,
		schedulerBillingHref,
		marketingOrigin
	}: Props = $props();

	const freeLaunchProductHref = $derived.by(() => {
		const slug = settings?.freeLaunchListingSlug?.trim();
		if (!slug) return null;
		return hostedMarketingHref(route(getRootPathPublicProductDetail(slug)), marketingOrigin);
	});

	const bundledLaunchTierLabel = $derived.by((): 'Standard' | 'Premium' | null => {
		if (!settings?.bundledLaunchSku) return null;
		return settings.bundledLaunchSku === 'premium' ? 'Premium' : 'Standard';
	});

	const freeLaunchDetailLabel = $derived.by(() => {
		if (!settings) return '';
		return settings.freeLaunchAvailable ? 'Available' : 'Used';
	});

	const showSchedulerChartRow = $derived.by(() => {
		if (!settings) return false;
		return settings.chartAutoListIncluded || settings.schedulerTrialBlocksLaunch;
	});

	const launchWalletRadials = $derived.by(() => {
		if (!settings) return [];
		return buildLaunchWorkspaceStatsRadialItems(settings, entries);
	});
</script>

<section class="mt-6" aria-labelledby="launch-entitlements-heading">
	<div
		class="rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5"
	>
		<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
			<div class="min-w-0 flex-1">
				<h2
					id="launch-entitlements-heading"
					class="text-balance text-lg font-semibold text-base-content sm:text-xl"
				>
					Launchpad & credits
				</h2>
				<p class="text-pretty mt-1 text-sm leading-6 text-base-content/65">
					Credits top up limits. Standard and Premium launches list your product on Launchpad.
					Scheduler plans are under plan overview.
				</p>
			</div>

			<div class="shrink-0">
				<Button variant="outline" size="sm" class="gap-1.5" href={launchesHref} disabled={!workspaceId}>
					<AbstractIcon
						name={icons.Rocket.name}
						class="size-4"
						width="16"
						height="16"
						aria-hidden="true"
					/>
					Buy launch & credits
				</Button>
			</div>
		</div>

		{#if !workspaceId}
			<p class="mt-4 text-sm text-base-content/70">Select a workspace to see launch entitlements.</p>
		{:else if !settings}
			<p class="mt-4 text-sm text-base-content/70">Loading launch entitlements…</p>
		{:else}
			<AccountStatsRadialGrid class="mt-6" items={launchWalletRadials} />

			<ul class="mt-6 space-y-2 border-t border-base-300 pt-4 text-sm text-base-content/85">
				<li class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
					<span class="font-medium text-base-content/60">Free launch</span>
					<span>
						{freeLaunchDetailLabel}
						{#if !settings.freeLaunchAvailable && freeLaunchProductHref}
							—
							<a
								class="link link-primary font-medium"
								href={freeLaunchProductHref}
								target="_blank"
								rel="noopener"
							>
								{settings.freeLaunchListingSlug}
							</a>
						{/if}
					</span>
				</li>
				<li class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
					<span class="font-medium text-base-content/60">Launch included with scheduler</span>
					<span class="text-pretty leading-snug">
						{#if !bundledLaunchTierLabel}
							Paid Solo plans and above include one Standard or Premium launch after your first
							scheduler invoice.
							<a href={launchesHref} class="link link-primary font-medium">See launch options</a>
						{:else if !settings.bundledLaunchGrantConsumed}
							One {bundledLaunchTierLabel} launch is ready — apply it when you publish a product.
							<a href={launchesHref} class="link link-primary font-medium">Open launch billing</a>
						{:else}
							Your included {bundledLaunchTierLabel} launch has been used.
						{/if}
					</span>
				</li>
				{#if showSchedulerChartRow}
					<li class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
						<span class="font-medium text-base-content/60">Leaderboard from calendar</span>
						<span class="text-pretty leading-snug">
							{#if settings.chartAutoListIncluded}
								Posts you schedule and publish appear on the leaderboard without spending
								credits.
							{:else}
								After your trial ends and your first invoice is paid, the published posts are listed in your product page and weekly post lists are unlimited.
								<a href={schedulerBillingHref} class="link link-primary font-medium"
									>View subscription plans</a
								>
							{/if}
						</span>
					</li>
				{/if}
				{#if settings.primaryListingSlug?.trim()}
					<li class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
						<span class="font-medium text-base-content/60">Primary listing</span>
						<span class="font-mono text-xs sm:text-sm">{settings.primaryListingSlug}</span>
					</li>
				{/if}
			</ul>
		{/if}
	</div>
</section>