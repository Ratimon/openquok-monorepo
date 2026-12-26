<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LaunchShowcaseCheckoutProduct } from '$lib/billing/constants/config';
	import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import type { LaunchShowcaseWorkspaceSettingsViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';
	import {
		PUBLIC_LAUNCHPAD_PLAN_META,
		PUBLIC_LAUNCHPAD_SKU_ORDER
	} from '$lib/billing/constants/publicLaunchpadPricingCatalog';
	import { cn } from '$lib/ui/helpers/common';

	import {
		bucketWorkspacePaidLaunchListings,
		formatPaidLaunchListingChip
	} from '$lib/launch-showcase/utils/product/workspacePaidLaunchListings';

	import BillingHostedCheckoutLead from '$lib/ui/components/billing/BillingHostedCheckoutLead.svelte';
	import BillingProductShopLayout from '$lib/ui/components/billing/BillingProductShopLayout.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';

	type Props = {
		settings: LaunchShowcaseWorkspaceSettingsViewModel | null;
		entries: LaunchShowcaseWorkspaceEntryViewModel[];
		initialEntryId?: string;
		billingEnabled: boolean;
		canManageBilling: boolean;
		checkoutBusy: boolean;
		beforePlanGrid?: Snippet;
		onCheckout: (product: LaunchShowcaseCheckoutProduct, entryId: string) => void;
	};

	let {
		settings,
		entries,
		initialEntryId = '',
		billingEnabled,
		canManageBilling,
		checkoutBusy,
		beforePlanGrid,
		onCheckout
	}: Props = $props();

	let selectedEntryId = $state('');
	let selectedSku = $state<'standard' | 'premium'>('standard');

	const checkoutEligibleEntries = $derived(
		entries.filter(
			(entry) => entry.status === 'draft' || entry.status === 'queued' || entry.status === 'unpublished'
		)
	);

	const launchSkus = $derived(
		PUBLIC_LAUNCHPAD_SKU_ORDER.filter((sku) => sku === 'standard' || sku === 'premium')
	);

	$effect(() => {
		const fromQuery = initialEntryId.trim();
		if (fromQuery && checkoutEligibleEntries.some((e) => e.id === fromQuery)) {
			selectedEntryId = fromQuery;
		} else if (!selectedEntryId && checkoutEligibleEntries.length === 1) {
			selectedEntryId = checkoutEligibleEntries[0]?.id ?? '';
		}
	});

	function entryLabel(entry: LaunchShowcaseWorkspaceEntryViewModel): string {
		const name = entry.productName?.trim() || entry.slug;
		const tier =
			entry.launchSku === 'standard' || entry.launchSku === 'premium'
				? ` · ${entry.launchSku}`
				: '';
		return `${name} (${entry.status}${tier})`;
	}

	function productForSku(sku: 'standard' | 'premium'): LaunchShowcaseCheckoutProduct {
		return sku === 'standard' ? 'launch_standard' : 'launch_premium';
	}

	const paidLaunchBuckets = $derived(bucketWorkspacePaidLaunchListings(entries));
</script>

<BillingProductShopLayout
	headingId="billing-launch-checkout-heading"
	iconName={icons.Rocket.name}
	title="One-time Launchpad listing"
	description="Upgrade a product listing with Standard or Premium launch — higher weekly post-list caps, guaranteed product page, and dofollow benefits."
	planChooserTitle="Choose a launch"
	{beforePlanGrid}
>
	{#snippet leadColumn()}
		<BillingHostedCheckoutLead
			headline="You're one step away from listing on Launchpad"
			body="Pick a listing and launch tier on the right, then continue to secure Stripe checkout. Prices shown in USD; you may pay in your local currency at checkout."
		/>
		{#if settings}
			<div class="rounded-xl border border-base-300 bg-base-100/80 p-4 text-sm text-base-content/85">
				<p class="font-semibold text-base-content">Launch extras</p>
				<ul class="mt-2 space-y-1">
					<li>
						<span class="text-base-content/60">Credits:</span>
						{settings.creditBalance}
					</li>
					<li>
						<span class="text-base-content/60">Plan-included launch:</span>
						{settings.bundledLaunchSku
							? `${settings.bundledLaunchSku}${settings.bundledLaunchGrantConsumed ? ' (used)' : ' (available)'}`
							: 'None'}
					</li>
					<li class="pt-1">
						<span class="text-base-content/60">Standard launch purchased:</span>
						{#if paidLaunchBuckets.standard.length === 0}
							None on listings
						{:else}
							{paidLaunchBuckets.standard.length}
							<span class="text-base-content/75">
								— {paidLaunchBuckets.standard.map((e) => formatPaidLaunchListingChip(e)).join('; ')}
							</span>
						{/if}
					</li>
					<li>
						<span class="text-base-content/60">Premium launch purchased:</span>
						{#if paidLaunchBuckets.premium.length === 0}
							None on listings
						{:else}
							{paidLaunchBuckets.premium.length}
							<span class="text-base-content/75">
								— {paidLaunchBuckets.premium.map((e) => formatPaidLaunchListingChip(e)).join('; ')}
							</span>
						{/if}
					</li>
					{#if paidLaunchBuckets.pendingPaidCheckout.length > 0}
						<li>
							<span class="text-base-content/60">Awaiting checkout:</span>
							{paidLaunchBuckets.pendingPaidCheckout
								.map((e) => `${formatPaidLaunchListingChip(e)} → ${e.targetLaunchSku}`)
								.join('; ')}
						</li>
					{/if}
				</ul>
			</div>
		{/if}
		{#if settings?.schedulerTrialBlocksLaunch}
			<div class="alert alert-info text-sm">
				Your plan includes a Standard or Premium launch at no extra cost after the trial ends. During trial,
				pay here for a one-time launch or use your free listing. Launch credits unlock after your first paid
				invoice.
			</div>
		{/if}
		{#if !billingEnabled}
			<div class="alert alert-info text-sm">
				Stripe is not configured. Launch checkout is disabled until billing env variables are set.
			</div>
		{:else if !canManageBilling}
			<div class="alert alert-warning text-sm">
				Only the workspace owner can purchase launch plans for this workspace.
			</div>
		{/if}
	{/snippet}

	{#snippet planColumn()}
		<div class="space-y-3">
			<label class="block text-xs font-medium text-base-content" for="billing-launch-entry-select">
				Product listing
			</label>
			<select
				id="billing-launch-entry-select"
				class="select select-bordered select-sm w-full"
				bind:value={selectedEntryId}
				disabled={checkoutEligibleEntries.length === 0}
			>
				<option value="">
					{checkoutEligibleEntries.length === 0 ? 'Create a product first' : 'Choose a listing'}
				</option>
				{#each checkoutEligibleEntries as entry (entry.id)}
					<option value={entry.id}>{entryLabel(entry)}</option>
				{/each}
			</select>
			<p class="text-xs text-base-content/55">
				Standard and Premium must be tied to a draft, queued, or unpublished product.
			</p>
		</div>

		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			{#each launchSkus as sku (sku)}
				{@const meta = PUBLIC_LAUNCHPAD_PLAN_META[sku]}
				<button
					type="button"
					class={cn(
						'flex min-h-[140px] flex-col rounded-2xl border p-4 text-left transition-colors',
						selectedSku === sku
							? 'border-primary bg-primary/5'
							: 'border-base-300 bg-base-100 hover:border-base-content/20'
					)}
					onclick={() => {
						selectedSku = sku;
					}}
				>
					<div class="text-base font-medium">{meta.name}</div>
					<div class="mt-2 text-2xl font-semibold">${meta.priceUsd}</div>
					<p class="mt-2 flex-1 text-xs text-base-content/65">{meta.tagline}</p>
				</button>
			{/each}
		</div>

		<Button
			type="button"
			variant="primary"
			class="w-full"
			disabled={!billingEnabled || !canManageBilling || checkoutBusy || !selectedEntryId}
			onclick={() => onCheckout(productForSku(selectedSku), selectedEntryId)}
		>
			{checkoutBusy ? 'Starting…' : 'Continue to checkout'}
		</Button>
	{/snippet}
</BillingProductShopLayout>