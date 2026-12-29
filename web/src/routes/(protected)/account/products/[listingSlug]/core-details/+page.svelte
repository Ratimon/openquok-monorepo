<script lang="ts">
	import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';

	import { onMount } from 'svelte';

	import { protectedAccountProductCoreDetailsPagePresenter } from '$lib/area-protected';
	import ProductProfileComposer from '$lib/ui/components/auto-launch/ProductProfileComposer.svelte';
	import { toast } from '$lib/ui/sonner';

	const pagePresenter = protectedAccountProductCoreDetailsPagePresenter;

	const listingContextVm = $derived(pagePresenter.coreDetailsListingContextVm);
	const profileId = $derived(listingContextVm.profileId);
	const publicListingSlug = $derived(listingContextVm.publicListingSlug);
	const listingEntryStatus = $derived(listingContextVm.listingEntryStatus);
	const listingEntryId = $derived(listingContextVm.listingEntryId);
	const workspaceId = $derived(listingContextVm.workspaceId);
	const editingProfile = $derived(pagePresenter.editingProfileVm);
	const submitting = $derived(pagePresenter.submitting);

	onMount(() => {
		pagePresenter.syncProfilesLoad();
	});

	$effect(() => {
		pagePresenter.syncEditingProfile(profileId);
	});

	async function onSubmit(values: AutoLaunchProfileSavePayload) {
		const result = await pagePresenter.saveCoreDetails(values, async () => undefined);
		if (result.ok) {
			toast.success('Core details saved.');
		} else {
			toast.error(result.error);
		}
	}
</script>

<h2 class="text-lg font-semibold">
	Core details
</h2>
<p class="mt-1 text-sm text-base-content/70">
	These fields feed your leaderboard product page and connected launch profiles.
</p>

{#if !profileId || !editingProfile}
	<p class="mt-6 text-sm text-base-content/70">Loading profile…</p>
{:else}
	<div class="mt-6">
		<ProductProfileComposer
			variant="inline"
			organizationId={workspaceId}
			initial={editingProfile}
			publicListingSlug={publicListingSlug}
			listingEntryStatus={listingEntryStatus}
			listingEntryId={listingEntryId}
			submitting={submitting}
			title="Core details"
			onSubmit={(values) => void onSubmit(values)}
		/>
	</div>
{/if}