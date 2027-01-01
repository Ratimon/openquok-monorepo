<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	import { protectedAccountProductLayoutPagePresenter } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import AccountAreaPageHeaderSync from '$lib/ui/components/account/AccountAreaPageHeaderSync.svelte';
	import AccountLaunchShowcaseProductShell from '$lib/ui/components/account/AccountLaunchShowcaseProductShell.svelte';

	type Props = { children: Snippet };

	let { children }: Props = $props();

	const layoutPresenter = protectedAccountProductLayoutPagePresenter;
	const ownerPresenter = launchShowcaseOwnerPresenter;

	const listingSlug = $derived(page.params.listingSlug ?? '');
	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const layoutVm = $derived(
		layoutPresenter.layoutPageVm({
			listingSlug,
			workspaceId,
			ownerPresenter
		})
	);

	$effect(() => {
		layoutPresenter.syncListingContext({
			workspaceId,
			listingSlug,
			ownerPresenter
		});
	});
</script>

<AccountAreaPageHeaderSync
	title={layoutVm.productTitle}
	currentPageLabel={layoutVm.productTitle}
	intermediateBreadcrumbs={[{ label: 'My products', href: layoutVm.accountProductsHref }]}
	headingId="account-launch-showcase-product-heading"
	description="Manage your social chart product page."
/>

{#if layoutVm.showWorkspacePrompt}
	<p class="text-sm text-base-content/70">Select a workspace to manage product listings.</p>
{:else if layoutVm.showNotFound}
	<p class="text-sm text-base-content/70">This listing was not found in the current workspace.</p>
{:else if layoutVm.showShell}
	<AccountLaunchShowcaseProductShell
		{listingSlug}
		productName={layoutVm.productTitle}
		entries={ownerPresenter.entries}
		organizationId={workspaceId!}
		entryId={layoutVm.entryId}
		entryStatus={layoutVm.entryStatus}
	>
		{@render children()}
	</AccountLaunchShowcaseProductShell>
{/if}