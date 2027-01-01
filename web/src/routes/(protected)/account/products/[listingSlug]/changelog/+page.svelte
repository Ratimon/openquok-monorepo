<script lang="ts">
	import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';

	import { onMount } from 'svelte';

	import { businessProfileDataFormSchema } from '$lib/auto-launch/auto-launch.types';
	import { autoLaunchProductsPresenter } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { toast } from '$lib/ui/sonner';
	import { workspaceSettingsPresenter } from '$lib/settings';

	import Button from '$lib/ui/buttons/Button.svelte';

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const profileId = $derived(overview?.entry.productProfileId ?? null);
	const editingProfile = $derived(autoLaunchProductsPresenter.editingProfileVm);

	let changelogText = $state('');
	let saving = $state(false);

	onMount(() => {
		void autoLaunchProductsPresenter.loadProfiles();
	});

	$effect(() => {
		const id = profileId;
		if (!id) return;
		autoLaunchProductsPresenter.openEditComposer(id);
	});

	$effect(() => {
		const initial =
			(editingProfile?.profileData as { chart_changelog?: string | null } | undefined)
				?.chart_changelog ?? overview?.changelog ?? '';
		changelogText = initial ?? '';
	});

	function profileToPayload(profile: NonNullable<typeof editingProfile>): AutoLaunchProfileSavePayload {
		return {
			name: profile.name,
			tagline: profile.tagline,
			description: profile.description,
			websiteUrl: profile.websiteUrl,
			logoUrl: profile.logoUrl,
			profileData: businessProfileDataFormSchema.parse({
				...profile.profileData,
				chart_changelog: changelogText.trim() || null
			}),
			integrationCustomerId: profile.integrationCustomerId
		};
	}

	async function saveChangelog() {
		if (!editingProfile) {
			toast.error('Profile not loaded yet.');
			return;
		}
		saving = true;
		try {
			const result = await autoLaunchProductsPresenter.saveProfile(profileToPayload(editingProfile));
			if (result.ok) {
				toast.success('Changelog saved.');
				if (workspaceId && overview?.entry.slug) {
					void launchShowcaseOwnerPresenter.loadOverview(workspaceId, overview.entry.slug);
				}
			} else {
				toast.error(result.error);
			}
		} finally {
			saving = false;
		}
	}
</script>

<h2 class="text-lg font-semibold">Changelog</h2>
<p class="mt-1 text-sm text-base-content/70">
	Plain-text updates appear on your public product page. Use short release notes your visitors can scan.
</p>

<textarea
	class="textarea textarea-bordered mt-4 min-h-48 w-full"
	bind:value={changelogText}
	placeholder="What shipped this week?"
	aria-label="Changelog"
></textarea>
<Button type="button" variant="primary" size="sm" class="mt-3" disabled={saving} onclick={() => void saveChangelog()}>
	{saving ? 'Saving…' : 'Save changelog'}
</Button>