<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';
	import LaunchShowcaseAddPostFlow from '$lib/ui/components/launch-showcase/LaunchShowcaseAddPostFlow.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { toast } from '$lib/ui/sonner';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { absoluteUrl, route, url } from '$lib/utils/path';

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const listingSlug = $derived(page.params.listingSlug ?? '');
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const loading = $derived(launchShowcaseOwnerPresenter.loading);

	const entryId = $derived(overview?.entry.id ?? '');
	const canAddPost = $derived(
		overview ? isLaunchShowcaseEntryAcceptingPosts(overview.entry.status) : false
	);

	const overviewHref = $derived(
		url(route(`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}`))
	);
	const historyHref = $derived(
		url(route(`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}/history`))
	);
	const oauthReturnTo = $derived(
		route(`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}/add-post`)
	);

	function goToOverview() {
		void goto(absoluteUrl(overviewHref));
	}

	function onSuccess() {
		toast.success('Post added to your listing.', {
			description: 'View it in Post history when import finishes processing.'
		});
		void goto(absoluteUrl(overviewHref));
	}
</script>

<h2 class="text-lg font-semibold">
	List another post
</h2>
<p class="mt-1 text-sm text-base-content/70">
	Add another showcase post to <strong>{overview?.entry.productName ?? listingSlug}</strong> without creating a
	new product page.
</p>

{#if loading && !overview}
	<p class="mt-4 text-sm text-base-content/70">Loading…</p>
{:else if !overview || overview.entry.slug !== listingSlug}
	<p class="mt-4 text-sm text-base-content/70">Could not load this listing.</p>
{:else if !canAddPost}
	<p class="mt-4 text-sm text-base-content/70">
		This listing cannot accept new posts in its current state ({overview.entry.status}).
	</p>
	<p class="mt-2">
		<InternalLink href={overviewHref} class="text-sm text-primary">Back to overview</InternalLink>
	</p>
{:else if workspaceId && entryId}
	<div class="mt-6">
		<LaunchShowcaseAddPostFlow
			organizationId={workspaceId}
			{entryId}
			{listingSlug}
			listingProductName={overview.entry.productName}
			{oauthReturnTo}
			onSuccess={onSuccess}
			onCancel={goToOverview}
		/>
	</div>
	<p class="mt-4 text-sm text-base-content/60">
		After import, see all post groups in
		<InternalLink href={historyHref} class="text-primary">
			Post history
		</InternalLink>.
	</p>
{:else}
	<p class="mt-4 text-sm text-base-content/70">Select a workspace to continue.</p>
{/if}