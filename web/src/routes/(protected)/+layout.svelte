<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	import { browser } from '$app/environment';
	import { page } from '$app/state';

	import SetPostingScheduleTimezone from '$lib/ui/components/SetPostingScheduleTimezone.svelte';
	import PostsLimitProvider from '$lib/ui/components/posts/PostsLimitProvider.svelte';
	import ChannelCapProvider from '$lib/ui/components/channels/ChannelCapProvider.svelte';
	import AcquisitionSurveyModal from '$lib/ui/components/onboarding/AcquisitionSurveyModal.svelte';
	import { getRootPathAccount, protectedBillingPagePresenter } from '$lib/area-protected';
	import { getRootPathProducts } from '$lib/area-protected/getRootPathProtectedArea';
	import { isHostedLaunchCheckoutReturn } from '$lib/billing/constants/accountProductsCheckoutReturn';
	import { route } from '$lib/utils/path';
	import { acquisitionSurveyPresenter } from '$lib/acquisition';
	import { protectedAppBillingPresenter, ownedAccountBillingPresenter, preloadStripe } from '$lib/billing';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { authenticationRepository } from '$lib/user-auth/index';

	type ProtectedLayoutProps = {
		children: Snippet;
		data: LayoutData;
	};

	let { children, data }: ProtectedLayoutProps = $props();

	const currentUser = $derived(
		(data as App.LayoutData)?.currentUser ?? authenticationRepository.currentUser ?? null
	);
	const isPlatformAdmin = $derived(
		(currentUser as { isPlatformAdmin?: boolean } | null)?.isPlatformAdmin === true
	);
	// /account/settings/password — allow password change without waiting on billing context (recovery / settings email).
	const accountPasswordSettingsPath = route(`${getRootPathAccount()}/settings/password`);
	const isAccountPasswordSettings = $derived(page.url.pathname === accountPasswordSettingsPath);

	const accountBillingPath = route(`${getRootPathAccount()}/billing`);
	const accountProductsPath = route(`${getRootPathAccount()}/${getRootPathProducts()}`);

	const checkoutId = $derived(page.url.searchParams.get('checkout'));
	const isLaunchCheckoutReturn = $derived(
		isHostedLaunchCheckoutReturn({
			pathname: page.url.pathname,
			searchParams: page.url.searchParams,
			accountBillingPath,
			accountProductsPath
		})
	);
	const checkoutBypass = $derived(protectedAppBillingPresenter.isCheckoutBypassed(checkoutId));
	const checkoutReturnInFlight = $derived(
		Boolean(checkoutId) &&
			protectedAppBillingPresenter.checkoutReturnInFlightFor === checkoutId
	);
	const currentWorkspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const acquisitionUserId = $derived(currentUser?.id ?? null);
	const acquisitionGateResolved = $derived(
		protectedAppBillingPresenter.hasResolvedBillingContext(currentWorkspaceId)
	);
	const acquisitionGateContext = $derived({
		isPlatformAdmin,
		billingContextResolved: acquisitionGateResolved,
		subscriptionSchedulerLocked: protectedAppBillingPresenter.subscriptionSchedulerLocked,
		workspaceId: currentWorkspaceId,
		userId: acquisitionUserId
	});

	/** Hold the shell until workspace billing context is loaded — avoids flashing limits before tier is known. */
	const gatePending = $derived(
		!isPlatformAdmin &&
			!isAccountPasswordSettings &&
			!checkoutBypass &&
			!checkoutReturnInFlight &&
			!protectedAppBillingPresenter.hasResolvedBillingContext(currentWorkspaceId)
	);

	/** Listing and chart submit routes stay in the app shell; scheduler is locked per-nav instead of a full-page gate. */
	const showAppShell = $derived(!gatePending);

	$effect(() => {
		workspaceSettingsPresenter.currentWorkspaceId;
		void protectedAppBillingPresenter.evaluate();
	});

	$effect(() => {
		if (!browser || !gatePending) return;
		void preloadStripe();
	});

	$effect(() => {
		if (!browser || !checkoutId || isLaunchCheckoutReturn) return;
		if (!protectedAppBillingPresenter.tryBeginCheckoutReturn(checkoutId)) return;

		void (async () => {
			try {
				const result =
					await protectedBillingPagePresenter.completeHostedCheckoutReturn(checkoutId);
				await protectedAppBillingPresenter.evaluate({ force: true });
				void ownedAccountBillingPresenter.load();
				const subscriptionReady = !protectedAppBillingPresenter.subscriptionSchedulerLocked;
				if (result !== 'pending_confirmation' && subscriptionReady) {
					protectedAppBillingPresenter.markCheckoutResolved(checkoutId);
				}
				if (subscriptionReady) {
					await acquisitionSurveyPresenter.evaluateEligibility(acquisitionGateContext, { force: true });
				}
			} finally {
				protectedAppBillingPresenter.endCheckoutReturn();
			}
		})();
	});

	$effect(() => {
		if (!browser || !showAppShell) return;
		void acquisitionSurveyPresenter.evaluateEligibility(acquisitionGateContext);
	});
</script>

<SetPostingScheduleTimezone />

{#if gatePending}
	<div class="flex min-h-screen items-center justify-center bg-base-200">
		<span class="loading loading-spinner loading-lg text-primary"></span>
	</div>
{:else}
	<PostsLimitProvider>
		<ChannelCapProvider>
			{@render children?.()}
		</ChannelCapProvider>
	</PostsLimitProvider>
	<AcquisitionSurveyModal
		bind:open={acquisitionSurveyPresenter.acquisitionOpen}
		isSubmitting={acquisitionSurveyPresenter.isSubmitting}
		gateContext={acquisitionGateContext}
		onSubmit={(source, otherDetail) =>
			acquisitionSurveyPresenter.submit(acquisitionGateContext, source, otherDetail)}
	/>
{/if}
