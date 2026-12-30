<script lang="ts">
	import { onMount } from 'svelte';

	import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
	import { launchShowcaseRepository } from '$lib/launch-showcase/index';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';
	import type {
		LaunchShowcaseProductPageViewModel,
		LaunchShowcaseProductPostViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { ActionVerificationModalStatus } from '$lib/core/ActionVerificationModal.presenter.svelte';
	import AccountLaunchShowcasePostHistoryPostRow from '$lib/ui/components/account/AccountLaunchShowcasePostHistoryPostRow.svelte';
	import ActionVerificationModal from '$lib/ui/modals/ActionVerificationModal.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { icons } from '$data/icons';
	import { route, url } from '$lib/utils/path';

	type DeleteListedPostModalData = {
		organizationId: string;
		entryId: string;
		showcasePostId: string;
		platformLabel: string;
	};

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const listingSlug = $derived(overview?.entry.slug ?? '');

	let productVm = $state<LaunchShowcaseProductPageViewModel | null>(null);
	let loading = $state(false);
	let deleteModalOpen = $state(false);
	let postPendingDelete = $state<DeleteListedPostModalData | null>(null);
	let deleteModalStatus = $state(ActionVerificationModalStatus.UNKNOWN);

	const entryId = $derived(productVm?.entryId ?? overview?.entry.id ?? '');

	const addPostHref = $derived(
		listingSlug
			? url(route(`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}/add-post`))
			: null
	);
	const canAddPost = $derived(
		overview ? isLaunchShowcaseEntryAcceptingPosts(overview.entry.status) : false
	);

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

	function openRemovePostModal(post: LaunchShowcaseProductPostViewModel): void {
		if (!workspaceId || !entryId) return;
		const platformLabel =
			resolveLaunchShowcaseLeadPostPlatformLabel(post.platform) ?? post.platform;
		postPendingDelete = {
			organizationId: workspaceId,
			entryId,
			showcasePostId: post.id,
			platformLabel
		};
		deleteModalOpen = true;
	}

	async function executeDeleteListedPost(
		data: unknown
	): Promise<{ success: boolean; message: string }> {
		const payload = data as DeleteListedPostModalData;
		deleteModalStatus = ActionVerificationModalStatus.SUBMITTING;
		try {
			const result = await launchShowcaseRepository.deleteListedShowcasePost({
				organizationId: payload.organizationId,
				entryId: payload.entryId,
				showcasePostId: payload.showcasePostId
			});
			if (!result.ok) {
				deleteModalStatus = ActionVerificationModalStatus.UNKNOWN;
				return { success: false, message: result.error };
			}
			deleteModalStatus = ActionVerificationModalStatus.SUBMITTED;
			return { success: true, message: 'Listed post removed.' };
		} catch {
			deleteModalStatus = ActionVerificationModalStatus.UNKNOWN;
			return { success: false, message: 'Could not remove listed post. Please try again.' };
		}
	}

	function handleDeleteListedPostSuccess(): void {
		postPendingDelete = null;
		deleteModalStatus = ActionVerificationModalStatus.UNKNOWN;
		void loadHistory();
	}

	const isRemovingPost = $derived(
		deleteModalStatus === ActionVerificationModalStatus.SUBMITTING
	);
</script>

<div class="flex flex-wrap items-start justify-between gap-3">
	<div class="min-w-0 space-y-1">
		<h2 class="text-lg font-semibold">Post history</h2>
		<p class="max-w-2xl text-sm text-base-content/70">
			Every post group you have listed, including posts that are not ranked on the current dashboard.
		</p>
	</div>
	{#if canAddPost && addPostHref}
		<Button href={addPostHref} variant="primary" size="sm" class="shrink-0">
			List another post
		</Button>
	{/if}
</div>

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
				<ul class="mt-2 space-y-3">
					{#each group.posts as post (post.id)}
						<AccountLaunchShowcasePostHistoryPostRow
							{post}
							removing={
								isRemovingPost && postPendingDelete?.showcasePostId === post.id
							}
							onRemove={() => openRemovePostModal(post)}
						/>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>
{/if}

{#if postPendingDelete}
	<ActionVerificationModal
		data={postPendingDelete}
		bind:open={deleteModalOpen}
		bind:status={deleteModalStatus}
		executionFunction={executeDeleteListedPost}
		buttonIconName={icons.Trash.name}
		buttonText="Remove post"
		modalTitle="Remove listed post"
		modalDescription={`Remove this ${postPendingDelete.platformLabel} post from your public product page and chart? Community notes on the same launch group are also removed. This cannot be undone.`}
		modalVerficationWithAnswer={true}
		modalVerificationAnswer="YES"
		confirmButtonVariant="red"
		onSuccess={handleDeleteListedPostSuccess}
	/>
{/if}