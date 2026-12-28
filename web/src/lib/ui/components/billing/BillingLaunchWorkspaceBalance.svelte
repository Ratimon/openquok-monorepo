<script lang="ts">
	import type { LaunchShowcaseWorkspaceSettingsViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import type { WorkspacePaidLaunchBuckets } from '$lib/launch-showcase/utils/product/workspacePaidLaunchListings';

	import {
		ACCOUNT_BILLING_TAB_CREDITS,
		accountBillingTabHref
	} from '$lib/billing/constants/accountBillingTabs';
	import { formatPaidLaunchListingChip } from '$lib/launch-showcase/utils/product/workspacePaidLaunchListings';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	type Props = {
		settings: LaunchShowcaseWorkspaceSettingsViewModel;
		buckets: WorkspacePaidLaunchBuckets;
	};

	let { settings, buckets }: Props = $props();

	const creditsHref = accountBillingTabHref(ACCOUNT_BILLING_TAB_CREDITS);

	const bundledDisplay = $derived.by(() => {
		const sku = settings.bundledLaunchSku;
		if (!sku) {
			return { value: '—', hint: 'Not included on your subscription' };
		}
		const label = sku === 'standard' ? 'Standard' : 'Premium';
		if (settings.bundledLaunchGrantConsumed) {
			return { value: label, hint: 'Already applied to a listing' };
		}
		return { value: label, hint: 'Use when you queue a listing' };
	});

	function listingSlugs(
		entries: readonly { slug: string; productName?: string | null }[]
	): string[] {
		return entries.map((e) => e.slug);
	}
</script>

<div class="rounded-xl border border-base-300 bg-base-100/80 p-4">
	<p class="text-sm font-semibold text-base-content">Launch balance</p>
	<p class="mt-1 text-xs text-base-content/60">
		Paid tiers are tied to each product listing after checkout — not a shared credit pool.
	</p>

	<div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
		<div class="rounded-xl border border-base-300 bg-base-200/30 px-4 py-3">
			<p class="text-xs font-medium text-base-content/70">Launch credits</p>
			<p class="mt-1 text-3xl font-bold tabular-nums text-base-content">{settings.creditBalance}</p>
			<p class="mt-1 text-xs leading-snug text-base-content/60">
				Scheduling overflow and extras — separate from Standard/Premium checkout.
				<InternalLink href={creditsHref} class="link link-primary">Buy credits</InternalLink>
			</p>
		</div>

		<div class="rounded-xl border border-base-300 bg-base-200/30 px-4 py-3">
			<p class="text-xs font-medium text-base-content/70">Bundled launch</p>
			<p class="mt-1 text-3xl font-bold capitalize text-base-content">{bundledDisplay.value}</p>
			<p class="mt-1 text-xs text-base-content/60">{bundledDisplay.hint}</p>
		</div>

		<div class="rounded-xl border border-base-300 bg-base-200/30 px-4 py-3">
			<p class="text-xs font-medium text-base-content/70">Standard (on listings)</p>
			<p class="mt-1 text-3xl font-bold tabular-nums text-base-content">
				{buckets.standard.length}
			</p>
			{#if buckets.standard.length > 0}
				<details class="mt-1 text-xs text-base-content/65">
					<summary class="cursor-pointer select-none hover:text-base-content">
						Assigned to {buckets.standard.length}
						{buckets.standard.length === 1 ? 'listing' : 'listings'}
					</summary>
					<p class="mt-1 break-words">{listingSlugs(buckets.standard).join(', ')}</p>
				</details>
			{:else}
				<p class="mt-1 text-xs text-base-content/60">No paid Standard listings yet</p>
			{/if}
		</div>

		<div class="rounded-xl border border-base-300 bg-base-200/30 px-4 py-3">
			<p class="text-xs font-medium text-base-content/70">Premium (on listings)</p>
			<p class="mt-1 text-3xl font-bold tabular-nums text-base-content">
				{buckets.premium.length}
			</p>
			{#if buckets.premium.length > 0}
				<details class="mt-1 text-xs text-base-content/65">
					<summary class="cursor-pointer select-none hover:text-base-content">
						Assigned to {buckets.premium.length}
						{buckets.premium.length === 1 ? 'listing' : 'listings'}
					</summary>
					<p class="mt-1 break-words">{listingSlugs(buckets.premium).join(', ')}</p>
				</details>
			{:else}
				<p class="mt-1 text-xs text-base-content/60">No paid Premium listings yet</p>
			{/if}
		</div>
	</div>

	{#if buckets.pendingPaidCheckout.length > 0}
		<div class="mt-4 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-base-content/85">
			<p class="font-medium text-base-content">Pending checkout</p>
			<ul class="mt-1 space-y-0.5">
				{#each buckets.pendingPaidCheckout as entry (entry.id)}
					<li>
						{formatPaidLaunchListingChip(entry)}
						<span class="text-base-content/55">→</span>
						<span class="capitalize">{entry.targetLaunchSku}</span>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>