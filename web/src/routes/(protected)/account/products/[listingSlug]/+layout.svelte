<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	import { getRootPathAccount } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { route, url } from '$lib/utils/path';
	import AccountAreaPageHeaderSync from '$lib/ui/components/account/AccountAreaPageHeaderSync.svelte';
	import AccountLaunchShowcaseProductShell from '$lib/ui/components/account/AccountLaunchShowcaseProductShell.svelte';

	type Props = { children: Snippet };

	let { children }: Props = $props();

	const listingSlug = $derived(page.params.listingSlug ?? '');
	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const ownerPresenter = launchShowcaseOwnerPresenter;

	const entryRow = $derived(
		ownerPresenter.entries.find((row) => row.slug === listingSlug) ?? null
	);
	const entryId = $derived(entryRow?.id ?? ownerPresenter.overview?.entry.id);
	const entryStatus = $derived(entryRow?.status ?? ownerPresenter.overview?.entry.status);
	const productTitle = $derived(
		ownerPresenter.overview?.entry.productName ??
			entryRow?.productName ??
			listingSlug
	);
	const breadcrumbCurrentLabel = $derived(productTitle);
	const accountProductsHref = $derived(url(route(`${getRootPathAccount()}/products`)));

	$effect(() => {
		const orgId = workspaceId;
		const slug = listingSlug;
		if (!orgId || !slug) return;
		void ownerPresenter.loadEntries(orgId);
		void ownerPresenter.loadOverview(orgId, slug);
		void ownerPresenter.loadWorkspaceSettings(orgId);
	});
</script>

<AccountAreaPageHeaderSync
	title={productTitle}
	currentPageLabel={breadcrumbCurrentLabel}
	intermediateBreadcrumbs={[{ label: 'My products', href: accountProductsHref }]}
	headingId="account-launch-showcase-product-heading"
	description="Manage your social chart product page."
/>

{#if !workspaceId}
	<p class="text-sm text-base-content/70">Select a workspace to manage product listings.</p>
{:else if !entryRow && !ownerPresenter.loading}
	<p class="text-sm text-base-content/70">This listing was not found in the current workspace.</p>
{:else}
	<AccountLaunchShowcaseProductShell
		{listingSlug}
		productName={productTitle}
		entries={ownerPresenter.entries}
		organizationId={workspaceId}
		entryId={entryId}
		{entryStatus}
	>
		{@render children()}
	</AccountLaunchShowcaseProductShell>
{/if}