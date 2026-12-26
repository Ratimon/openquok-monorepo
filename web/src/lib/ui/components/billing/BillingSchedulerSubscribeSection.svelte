<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { BillingPlanViewModel } from '$lib/billing';
	import type { PaidSubscriptionTier, SubscriptionPeriod } from 'openquok-common';

	import { onDestroy, onMount } from 'svelte';

	import {
		billingPresenter,
		protectedAppBillingPresenter,
		preloadStripe,
		tierDisplayName
	} from '$lib/billing';
	import { icons } from '$data/icons';
	import { workspaceSettingsPresenter, WorkspaceSettingsStatus } from '$lib/settings';
	import { cn } from '$lib/ui/helpers/common';

	import BillingFaq from '$lib/ui/components/billing/BillingFaq.svelte';
	import BillingPeriodToggle from '$lib/ui/components/billing/BillingPeriodToggle.svelte';
	import BillingPlanFeatures from '$lib/ui/components/billing/BillingPlanFeatures.svelte';
	import BillingProductShopLayout from '$lib/ui/components/billing/BillingProductShopLayout.svelte';
	import EmbeddedBilling from '$lib/ui/components/billing/EmbeddedBilling.svelte';
	import BillingEmbeddedCheckoutLead from '$lib/ui/components/billing/BillingEmbeddedCheckoutLead.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';

	type Props = {
		companyName?: string;
		checkoutEnabled?: boolean;
		beforePlanGrid?: Snippet;
	};

	let { companyName = 'OpenQuok', checkoutEnabled = true, beforePlanGrid }: Props = $props();

	let period = $state<SubscriptionPeriod>('MONTHLY');
	let selectedTier = $state<PaidSubscriptionTier>('ULTIMATE');
	let checkoutSecret = $state<string | null>(null);
	let checkoutLoading = $state(false);
	let checkoutLoadFailed = $state(false);
	let checkoutErrorMessage = $state<string | null>(null);
	let checkoutRequestId = 0;

	const pricingVm = $derived(protectedAppBillingPresenter.pricingVm);
	const paidPlans = $derived(
		(pricingVm?.plansVm ?? []).filter((plan) => plan.tier !== 'FREE')
	);
	const selectedPlan = $derived(
		paidPlans.find((plan) => plan.tier === selectedTier) ?? paidPlans[0] ?? null
	);
	const allowTrial = $derived(pricingVm?.currentVm?.billing?.allowTrial ?? false);
	const organizationId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const workspaceReady = $derived(
		Boolean(organizationId) &&
			workspaceSettingsPresenter.status !== WorkspaceSettingsStatus.LOADING &&
			workspaceSettingsPresenter.status !== WorkspaceSettingsStatus.CREATING
	);
	const showPaymentShell = $derived(
		checkoutEnabled && workspaceReady && (!checkoutLoadFailed || Boolean(checkoutSecret))
	);

	async function refreshCheckoutSecret(): Promise<void> {
		if (!checkoutEnabled || !workspaceReady || !selectedTier) {
			checkoutSecret = null;
			checkoutLoadFailed = false;
			checkoutErrorMessage = null;
			checkoutLoading = false;
			return;
		}

		const requestId = ++checkoutRequestId;
		checkoutLoading = true;
		checkoutLoadFailed = false;
		checkoutErrorMessage = null;

		try {
			const result = await billingPresenter.loadEmbeddedCheckoutSecret(selectedTier, period);
			if (requestId !== checkoutRequestId) return;

			if (result.clientSecret) {
				checkoutSecret = result.clientSecret;
				checkoutLoadFailed = false;
			} else if (!checkoutSecret) {
				checkoutLoadFailed = true;
				checkoutErrorMessage = result.errorMessage;
			}
		} catch {
			if (requestId !== checkoutRequestId) return;
			if (!checkoutSecret) {
				checkoutLoadFailed = true;
				checkoutErrorMessage = 'Could not start checkout. Try again.';
			}
		} finally {
			if (requestId === checkoutRequestId) {
				checkoutLoading = false;
			}
		}
	}

	function planPrice(plan: BillingPlanViewModel): number {
		return period === 'YEARLY' ? plan.yearPrice : plan.monthPrice;
	}

	$effect(() => {
		workspaceReady;
		organizationId;
		selectedTier;
		period;
		checkoutEnabled;
		void refreshCheckoutSecret();
	});

	$effect(() => {
		const firstPaidTier = paidPlans[0]?.tier;
		if (!firstPaidTier) return;
		if (!paidPlans.some((plan) => plan.tier === selectedTier)) {
			selectedTier = firstPaidTier as PaidSubscriptionTier;
		}
	});

	onMount(() => {
		void preloadStripe();
	});

	onDestroy(() => {
		checkoutRequestId += 1;
		checkoutSecret = null;
	});
</script>

<BillingProductShopLayout
	headingId="billing-scheduler-subscribe-heading"
	iconName={icons.CalendarClock.name}
	title="Unlock scheduler & auto-submit"
	description="Start a free trial or subscribe to schedule and publish from the calendar, use templates, plugs, and analytics, and run directory auto-submit from your browser."
	showTrialHero
	{allowTrial}
	planChooserTitle="Choose a plan"
	{beforePlanGrid}
>
	{#snippet planChooserExtra()}
		<BillingPeriodToggle
			{period}
			onPeriodChange={(next) => {
				period = next;
			}}
		/>
	{/snippet}

	{#snippet leadColumn()}
		{#if !checkoutEnabled}
			<div class="alert alert-info text-sm">
				<span>
					Stripe billing is not configured in this environment. Plans below are for reference.
				</span>
			</div>
		{:else if !workspaceReady}
			<div class="flex justify-center py-10">
				<span class="loading loading-spinner loading-lg text-primary"></span>
			</div>
		{:else if !showPaymentShell}
			<div class="flex flex-col gap-4">
				<BillingEmbeddedCheckoutLead {companyName} />
				<div class="flex flex-col items-center gap-3 rounded-xl border border-base-300 bg-base-100/50 p-6 text-center" role="alert">
					<p class="text-sm text-base-content/80">
						{checkoutErrorMessage ??
							'We could not start checkout for this plan. Check your Stripe configuration and try again.'}
					</p>
					<Button variant="primary" onclick={() => void refreshCheckoutSecret()}>Retry checkout</Button>
				</div>
			</div>
		{:else}
			<BillingEmbeddedCheckoutLead {companyName} />
			{#key checkoutSecret}
				<EmbeddedBilling
					clientSecret={checkoutSecret ?? ''}
					showCoupon={period === 'MONTHLY'}
					checkoutUpdating={checkoutLoading || !checkoutSecret}
				/>
			{/key}
		{/if}
	{/snippet}

	{#snippet planColumn()}
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			{#each paidPlans as plan (plan.tier)}
				<button
					type="button"
					class={cn(
						'flex min-h-[108px] cursor-pointer flex-col rounded-2xl border p-4 text-left transition-colors',
						selectedTier === plan.tier
							? 'border-primary bg-primary/5'
							: 'border-base-300 bg-base-100 hover:border-base-content/20'
					)}
					disabled={!checkoutEnabled || !workspaceReady}
					onclick={() => {
						selectedTier = plan.tier as PaidSubscriptionTier;
					}}
				>
					<div class="text-base font-medium">{tierDisplayName(plan.tier)}</div>
					<div class="mt-2 flex items-end gap-1">
						<span class="text-2xl font-semibold">${planPrice(plan)}</span>
						<span class="pb-0.5 text-xs text-base-content/60">
							{period === 'MONTHLY' ? '/ month' : '/ year'}
						</span>
					</div>
				</button>
			{/each}
		</div>

		{#if selectedPlan}
			<BillingPlanFeatures planVm={selectedPlan} />
		{/if}
	{/snippet}

	{#snippet planFooter()}
		<BillingFaq {allowTrial} />
	{/snippet}
</BillingProductShopLayout>