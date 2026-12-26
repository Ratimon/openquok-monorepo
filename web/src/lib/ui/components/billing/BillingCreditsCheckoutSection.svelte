<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LaunchShowcaseCheckoutProduct } from '$lib/billing/constants/config';
	import type { LaunchShowcaseWorkspaceSettingsViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';
	import {
		PUBLIC_LAUNCHPAD_CREDIT_PLAN_META,
		PUBLIC_LAUNCHPAD_CREDIT_SKU_ORDER
	} from '$lib/billing/constants/publicLaunchpadPricingCatalog';
	import type { PublicPricingLaunchCreditSku } from '$lib/billing/constants/publicLaunchpadPricingCatalog';
	import { cn } from '$lib/ui/helpers/common';

	import BillingHostedCheckoutLead from '$lib/ui/components/billing/BillingHostedCheckoutLead.svelte';
	import BillingProductShopLayout from '$lib/ui/components/billing/BillingProductShopLayout.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';

	type Props = {
		settings: LaunchShowcaseWorkspaceSettingsViewModel | null;
		billingEnabled: boolean;
		canManageBilling: boolean;
		checkoutBusy: boolean;
		beforePlanGrid?: Snippet;
		onCheckout: (product: LaunchShowcaseCheckoutProduct) => void;
	};

	let {
		settings,
		billingEnabled,
		canManageBilling,
		checkoutBusy,
		beforePlanGrid,
		onCheckout
	}: Props = $props();

	let selectedSku = $state<PublicPricingLaunchCreditSku>('credit_200');

	function productForSku(sku: PublicPricingLaunchCreditSku): LaunchShowcaseCheckoutProduct {
		return sku;
	}
</script>

<BillingProductShopLayout
	headingId="billing-credits-checkout-heading"
	iconName={icons.Sparkles.name}
	title="Launch credits"
	description="Top up credits for extra scheduling over your monthly cap, weekly post lists, and listing scheduled posts on Launchpad when your plan does not include that."
	planChooserTitle="Choose a pack"
	{beforePlanGrid}
>
	{#snippet leadColumn()}
		<BillingHostedCheckoutLead
			headline="Add credits to your launch wallet"
			body="Select a pack on the right and continue to Stripe checkout. One credit covers one overflow unit (scheduling, post list, or leaderboard listing from a publish). Prices shown in USD."
		/>
		{#if settings}
			<div class="rounded-xl border border-base-300 bg-base-100/80 p-4">
				<p class="text-sm font-semibold text-base-content">Current balance</p>
				<p class="mt-2 text-3xl font-bold text-base-content">{settings.creditBalance}</p>
				<p class="mt-1 text-sm text-base-content/70">Credits on this workspace</p>
			</div>
		{/if}
		{#if !billingEnabled}
			<div class="alert alert-info text-sm">
				Stripe is not configured. Credit checkout is disabled until billing env variables are set.
			</div>
		{:else if !canManageBilling}
			<div class="alert alert-warning text-sm">
				Only the workspace owner can purchase credits for this workspace.
			</div>
		{/if}
	{/snippet}

	{#snippet planColumn()}
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			{#each PUBLIC_LAUNCHPAD_CREDIT_SKU_ORDER as sku (sku)}
				{@const meta = PUBLIC_LAUNCHPAD_CREDIT_PLAN_META[sku]}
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
			disabled={!billingEnabled || !canManageBilling || checkoutBusy}
			onclick={() => onCheckout(productForSku(selectedSku))}
		>
			{checkoutBusy ? 'Starting…' : 'Continue to checkout'}
		</Button>
	{/snippet}
</BillingProductShopLayout>