<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { icons } from '$data/icons';
	import {
		getRootPathAccount,
		getRootPathProducts,
		protectedAccountProductsPagePresenter,
		protectedBillingPagePresenter
	} from '$lib/area-protected';
	import { accountProductsHrefWithoutCheckout } from '$lib/billing/constants/accountProductsPaths';
	import { isAccountProductsLaunchCheckoutReturn } from '$lib/billing/constants/accountProductsCheckoutReturn';
	import { protectedAppBillingPresenter } from '$lib/billing';
	import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import {
		LOCAL_CHART_DEMO_LISTING_SLUG,
		LOCAL_CHART_DEMO_ORG_ID
	} from '$lib/launch-showcase/constants/localChartDemoWorkspace';
	import { formatLaunchWorkspaceEntitlementsOneLiner } from '$lib/launch-showcase/utils/product/formatLaunchWeeklyPostLists';
	import AccountAreaPageHeaderSync from '$lib/ui/components/account/AccountAreaPageHeaderSync.svelte';
	import AccountWorkspaceLaunchListings from '$lib/ui/components/account/AccountWorkspaceLaunchListings.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { route, url } from '$lib/utils/path';

	const pagePresenter = protectedAccountProductsPagePresenter;

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const workspaceName = $derived(
		workspaceSettingsPresenter.workspacesVm.find((w) => w.id === workspaceId)?.name?.trim() ??
			null
	);
	const workspaceTitleLabel = $derived(workspaceName ?? 'this workspace');
	const workspaceHeaderTitle = $derived(`${workspaceTitleLabel}'s all products`);
	const workspaceTitleSegments = $derived([
		{ text: `${workspaceTitleLabel}'s `, style: 'plain' as const },
		{ text: 'all products', style: 'sticker' as const }
	]);
	const workspacesVm = $derived(workspaceSettingsPresenter.workspacesVm);
	const entries = $derived(pagePresenter.entriesVm);
	const productCount = $derived(entries.length);
	const loading = $derived(pagePresenter.loading);
	const chartDemoWorkspace = $derived(
		workspacesVm.find((w) => w.id === LOCAL_CHART_DEMO_ORG_ID) ?? null
	);
	const showChartDemoWorkspaceHint = $derived(
		Boolean(
			chartDemoWorkspace &&
				workspaceId &&
				chartDemoWorkspace.id !== workspaceId &&
				!loading &&
				entries.length === 0
		)
	);

	async function switchToChartDemoWorkspace(): Promise<void> {
		if (!chartDemoWorkspace) return;
		await workspaceSettingsPresenter.switchWorkspace(chartDemoWorkspace.id);
	}

	const accountProductsBase = route(`${getRootPathAccount()}/${getRootPathProducts()}`);
	const accountProductsPath = accountProductsBase;
	const checkoutId = $derived(page.url.searchParams.get('checkout'));
	const checkoutEntryId = $derived(page.url.searchParams.get('entryId')?.trim() ?? '');
	const submitHref = url(route(getRootPathPublicSubmit()));
	const submitNewHref = url(route(`${getRootPathPublicSubmit()}/new`));
	const workspaceLaunchSettings = $derived(launchShowcaseOwnerPresenter.workspaceSettings);
	const entitlementsOneLiner = $derived(
		workspaceLaunchSettings
			? formatLaunchWorkspaceEntitlementsOneLiner(workspaceLaunchSettings)
			: null
	);

	$effect(() => {
		void workspaceId;
		pagePresenter.syncWorkspaceEntries();
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		void launchShowcaseOwnerPresenter.loadWorkspaceSettings(orgId);
	});

	const shouldCompleteProductsLaunchCheckoutReturn = $derived(
		Boolean(checkoutId) &&
			isAccountProductsLaunchCheckoutReturn({
				pathname: page.url.pathname,
				searchParams: page.url.searchParams,
				accountProductsPath
			})
	);

	$effect(() => {
		if (!browser || !checkoutId || !shouldCompleteProductsLaunchCheckoutReturn) return;
		if (!protectedAppBillingPresenter.tryBeginCheckoutReturn(checkoutId)) return;

		const entryId = checkoutEntryId;

		void (async () => {
			try {
				const result = await protectedBillingPagePresenter.completeLaunchCheckoutReturn(checkoutId);
				pagePresenter.syncWorkspaceEntries();
				if (
					result === 'success' ||
					result === 'pending_confirmation' ||
					result === 'unauthorized'
				) {
					protectedAppBillingPresenter.markCheckoutResolved(checkoutId);
				}
			} finally {
				protectedAppBillingPresenter.endCheckoutReturn();
				const withoutCheckout = accountProductsHrefWithoutCheckout(entryId || undefined);
				if (browser && page.url.href !== withoutCheckout) {
					void goto(withoutCheckout, { replaceState: true, keepFocus: true, noScroll: true });
				}
			}
		})();
	});
</script>

<AccountAreaPageHeaderSync
	title={workspaceHeaderTitle}
	titleStyledSegments={workspaceTitleSegments}
	currentPageLabel="My products"
	headingId="account-products-heading"
	description="Each product listing is one public Launchpad page. Launch product for your new page with backlink. Add showcased social posts from an existing listing."
/>

<div class="space-y-6 rounded-lg border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="min-w-0 space-y-1">
			<h2 class="text-lg font-bold tracking-tight text-base-content sm:text-xl">
				My Products ({productCount})
			</h2>
			<p class="max-w-2xl text-sm text-base-content/70">
				<span class="font-medium text-base-content">Launch product</span> opens a new public page at a unique slug.
				To showcase another social post on an existing page, use
				<span class="font-medium text-base-content">Add post</span> on that listing.
			</p>
		</div>
		<Button href={submitNewHref} variant="primary" class="shrink-0 gap-1.5">
			<AbstractIcon name={icons.Plus.name} class="size-4" width="16" height="16" />
			Launch product
		</Button>
	</div>

	<AccountWorkspaceLaunchListings
		{workspaceId}
		{entries}
		{loading}
		workspaceLaunchSettings={workspaceLaunchSettings}
		showChartDemoWorkspaceHint={showChartDemoWorkspaceHint}
		chartDemoWorkspaceName={chartDemoWorkspace?.name ?? null}
		onSwitchToChartDemoWorkspace={switchToChartDemoWorkspace}
		submitLearnHref={submitHref}
	/>

	{#if entitlementsOneLiner}
		<p class="text-xs text-base-content/55">{entitlementsOneLiner}</p>
	{/if}
</div>