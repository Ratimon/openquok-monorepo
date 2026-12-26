<script lang="ts">
	import { onMount } from 'svelte';

	import { launchShowcaseRepository } from '$lib/launch-showcase/index';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const listingSlug = $derived(overview?.entry.slug ?? '');

	let productVm = $state<LaunchShowcaseProductPageViewModel | null>(null);
	let loading = $state(false);

	async function loadHistory() {
		if (!listingSlug || !workspaceId) {
			productVm = null;
			return;
		}
		loading = true;
		try {
			productVm = await launchShowcaseRepository.getProductBySlug(listingSlug, {
				organizationId: workspaceId
			});
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadHistory();
	});

	$effect(() => {
		void listingSlug;
		void workspaceId;
		void loadHistory();
	});
</script>

<h2 class="text-lg font-semibold">
	Post history
</h2>
<p class="mt-1 text-sm text-base-content/70">
	Every post group you have listed, including posts that are not ranked on the current dashboard.
</p>

{#if loading}
	<p class="mt-4 text-sm text-base-content/70">Loading…</p>
{:else if !productVm || productVm.postGroups.length === 0}
	<p class="mt-4 text-sm text-base-content/70">No post groups yet.</p>
{:else}
	<ul class="mt-4 flex flex-col gap-3">
		{#each productVm.postGroups as group (group.id)}
			<li class="rounded-lg border border-base-300 px-4 py-3 text-sm">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="font-medium">
						{new Date(group.publishedAt).toLocaleString()}
					</span>
					<span class="badge badge-sm {group.onChart ? 'badge-success' : 'badge-ghost'}">
						{group.onChart ? 'On leaderboard' : 'Not on leaderboard'}
					</span>
				</div>
				<ul class="mt-2 space-y-2">
					{#each group.posts as post (post.id)}
						<li class="text-base-content/80">
							<span class="capitalize">{post.platform}</span>
							{#if post.title}
								— {post.title}
							{/if}
							<ExternalLink href={post.postUrl} class="ml-1 text-primary">Open</ExternalLink>
						</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>
{/if}