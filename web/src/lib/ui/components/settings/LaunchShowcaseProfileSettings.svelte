<script lang="ts">
	import { onMount } from 'svelte';

	import { autoLaunchProductsPresenter } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { toast } from '$lib/ui/sonner';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { page } from '$app/state';
	import { getRootPathPublicCreator } from '$lib/area-public/constants/getRootPathPublicCreators';
	import { hasPublicUsername } from '$lib/account/utils/hasPublicUsername';
	import { profileRepository } from '$lib/account';

	type Props = {
		displayUsername: string | null;
	};

	let { displayUsername }: Props = $props();

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const settings = $derived(launchShowcaseOwnerPresenter.workspaceSettings);
	const profiles = $derived(autoLaunchProductsPresenter.profilesVm);

	let defaultProfileId = $state<string>('');
	let savingDefault = $state(false);

	const creatorHref = $derived.by(() => {
		if (!hasPublicUsername(displayUsername)) return null;
		return hostedMarketingHref(
			`/${getRootPathPublicCreator(displayUsername!)}`,
			page.url.origin
		);
	});

	onMount(() => {
		void autoLaunchProductsPresenter.loadProfiles();
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		void launchShowcaseOwnerPresenter.loadWorkspaceSettings(orgId);
	});

	$effect(() => {
		defaultProfileId = settings?.defaultImportProductProfileId ?? '';
	});

	function formatDeadline(iso: string | null): string {
		if (!iso) return 'No deadline — you meet the note rule or have lifetime dofollow.';
		return `Post a qualifying note on someone else's listing by ${new Date(iso).toLocaleDateString()}.`;
	}

	async function saveDefaultProfile() {
		if (!workspaceId) return;
		savingDefault = true;
		try {
			const ok = await launchShowcaseOwnerPresenter.saveDefaultImportProfile(
				workspaceId,
				defaultProfileId === '' ? null : defaultProfileId
			);
			if (ok) toast.success('Default import profile updated.');
			else toast.error('Could not update default profile.');
		} finally {
			savingDefault = false;
		}
	}
</script>

<div class="flex flex-col gap-3 p-4 sm:p-6">
	<div>
		<h3 class="text-sm font-semibold text-base-content">Launchpad (workspace)</h3>
		<p class="mt-1 text-xs text-base-content/60">
			Applies to the workspace selected in the header. Creator slug is your personal username below.
		</p>
	</div>

	<div class="rounded-lg border border-base-300 bg-base-100 px-4 py-3 text-sm">
		<p class="font-medium text-base-content">Creator profile</p>
		<p class="mt-1 text-base-content/70">
			{#if hasPublicUsername(displayUsername)}
				@{displayUsername}
				{#if creatorHref}
					— <a href={creatorHref} class="link link-primary" target="_blank" rel="noopener">View creator page</a>
				{/if}
			{:else}
				Set a username above to publish playbooks and public creator tabs.
			{/if}
		</p>
	</div>

	<div class="rounded-lg border border-base-300 bg-base-100 px-4 py-3 text-sm">
		<label class="font-medium text-base-content" for="default-import-profile">Default import profile</label>
		<p class="mt-1 text-xs text-base-content/60">
			Used when you import native social posts from connected accounts into Launchpad.
		</p>
		<select
			id="default-import-profile"
			class="select select-bordered select-sm mt-2 w-full max-w-md"
			bind:value={defaultProfileId}
			disabled={!workspaceId || profiles.length === 0}
		>
			<option value="">None selected</option>
			{#each profiles as profile (profile.id)}
				{#if profile.profileKind !== 'directory_variant'}
					<option value={profile.id}>{profile.name}</option>
				{/if}
			{/each}
		</select>
		<Button
			type="button"
			variant="outline"
			size="sm"
			class="mt-2"
			disabled={savingDefault || !workspaceId}
			onclick={() => void saveDefaultProfile()}
		>
			{savingDefault ? 'Saving…' : 'Save default'}
		</Button>
	</div>

	<div class="rounded-lg border border-dashed border-base-300 bg-base-200/40 px-4 py-3 text-sm text-base-content/80">
		<p class="font-medium text-base-content">Entitlements (read-only)</p>
		{#if !workspaceId}
			<p class="mt-2">Select a workspace to see Launchpad entitlements.</p>
		{:else if !settings}
			<p class="mt-2">Loading…</p>
		{:else}
			<ul class="mt-2 space-y-1">
				<li>
					<span class="text-base-content/60">Credits:</span>
					{settings.creditBalance}
				</li>
				<li>
					<span class="text-base-content/60">Bundled launch:</span>
					{settings.bundledLaunchSku
						? `${settings.bundledLaunchSku}${settings.bundledLaunchGrantConsumed ? ' (used)' : ' (available)'}`
						: 'None'}
				</li>
				{#if settings.primaryListingSlug}
					<li>
						<span class="text-base-content/60">Posts listed this week ({settings.primaryListingSlug}):</span>
						{#if settings.weeklyNewListingsLimit == null && settings.chartAutoListIncluded}
							Unlimited ({settings.weeklyNewListingsUsed} added)
						{:else if settings.weeklyNewListingsLimit != null}
							{settings.weeklyNewListingsUsed} / {settings.weeklyNewListingsLimit}
						{:else}
							{settings.weeklyNewListingsUsed} added
						{/if}
					</li>
					<li>
						<span class="text-base-content/60">On leaderboard:</span>
						{settings.onChartPostGroups}
					</li>
					<li>
						<span class="text-base-content/60">Website dofollow:</span>
						{settings.websiteDofollow ? 'Yes' : 'No'}
					</li>
					<li>
						<span class="text-base-content/60">Note deadline:</span>
						{formatDeadline(settings.nextQualifyingNoteBy)}
					</li>
				{:else}
					<li>No Product listed in this workspace yet.</li>
				{/if}
			</ul>
		{/if}
	</div>
</div>