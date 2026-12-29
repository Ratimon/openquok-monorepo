<script lang="ts">
	import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';

	import { onMount } from 'svelte';

	import { autoLaunchProductsPresenter } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import ProductProfileComposer from '$lib/ui/components/auto-launch/ProductProfileComposer.svelte';
	import { toast } from '$lib/ui/sonner';
	import { workspaceSettingsPresenter } from '$lib/settings';

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const profileId = $derived(overview?.entry.productProfileId ?? null);
	const publicListingSlug = $derived(overview?.entry.slug ?? '');
	const listingEntryStatus = $derived(overview?.entry.status ?? null);
	const listingEntryId = $derived(overview?.entry.id ?? null);
	const editingProfile = $derived(autoLaunchProductsPresenter.editingProfileVm);
	const submitting = $derived(autoLaunchProductsPresenter.composerSubmitting);

	onMount(() => {
		void autoLaunchProductsPresenter.loadProfiles();
	});

	$effect(() => {
		const id = profileId;
		if (!id) return;
		autoLaunchProductsPresenter.selectProfileForEditing(id, 'general');
	});

	async function onSubmit(values: AutoLaunchProfileSavePayload) {
		const result = await autoLaunchProductsPresenter.saveProfile(values, async () => undefined);
		if (result.ok) {
			toast.success('Core details saved.');
			if (workspaceId && overview?.entry.slug) {
				void launchShowcaseOwnerPresenter.loadOverview(workspaceId, overview.entry.slug);
			}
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