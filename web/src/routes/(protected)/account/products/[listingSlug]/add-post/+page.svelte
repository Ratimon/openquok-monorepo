<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { protectedAccountProductAddPostPagePresenter } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import LaunchShowcaseAddPostFlow from '$lib/ui/components/launch-showcase/LaunchShowcaseAddPostFlow.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { toast } from '$lib/ui/sonner';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { absoluteUrl } from '$lib/utils/path';

	const pagePresenter = protectedAccountProductAddPostPagePresenter;

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const listingSlug = $derived(page.params.listingSlug ?? '');
	const pageVm = $derived(
		pagePresenter.addPostPageVm({
			listingSlug,
			workspaceId,
			ownerPresenter: launchShowcaseOwnerPresenter
		})
	);

	function goToOverview() {
		void goto(absoluteUrl(pageVm.overviewHref));
	}

	function onSuccess() {
		toast.success('Post added to your listing.', {
			description: 'View it in Post history when import finishes processing.'
		});
		void goto(absoluteUrl(pageVm.overviewHref));
	}
</script>

<h2 class="text-lg font-semibold">
	List another post
</h2>
<p class="mt-1 text-sm text-base-content/70">
	Add another showcase post to <strong>{pageVm.productNameLabel}</strong> without creating a
	new product page.
</p>

{#if pageVm.loading && !launchShowcaseOwnerPresenter.overview}
	<p class="mt-4 text-sm text-base-content/70">Loading…</p>
{:else if !pageVm.overviewMatchesRoute}
	<p class="mt-4 text-sm text-base-content/70">Could not load this listing.</p>
{:else if !pageVm.canAddPost}
	<p class="mt-4 text-sm text-base-content/70">
		This listing cannot accept new posts in its current state ({launchShowcaseOwnerPresenter.overview?.entry.status}).
	</p>
	<p class="mt-2">
		<InternalLink href={pageVm.overviewHref} class="text-sm text-primary">Back to overview</InternalLink>
	</p>
{:else if pageVm.showAddPostFlow}
	<div class="mt-6">
		<LaunchShowcaseAddPostFlow
			organizationId={pageVm.workspaceId!}
			entryId={pageVm.entryId}
			listingSlug={pageVm.listingSlug}
			listingProductName={launchShowcaseOwnerPresenter.overview?.entry.productName ?? null}
			oauthReturnTo={pageVm.oauthReturnTo}
			onSuccess={onSuccess}
			onCancel={goToOverview}
		/>
	</div>
	<p class="mt-4 text-sm text-base-content/60">
		After import, see all post groups in
		<InternalLink href={pageVm.historyHref} class="text-primary">
			Post history
		</InternalLink>.
	</p>
{:else}
	<p class="mt-4 text-sm text-base-content/70">Select a workspace to continue.</p>
{/if}