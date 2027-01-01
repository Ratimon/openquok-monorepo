<script lang="ts">
	import {
		protectedAccountProductHistoryPagePresenter,
		type DeleteListedPostModalDataViewModel
	} from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { ActionVerificationModalStatus } from '$lib/core/ActionVerificationModal.presenter.svelte';
	import AccountLaunchShowcasePostHistoryPostRow from '$lib/ui/components/account/AccountLaunchShowcasePostHistoryPostRow.svelte';
	import ActionVerificationModal from '$lib/ui/modals/ActionVerificationModal.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { icons } from '$data/icons';

	const pagePresenter = protectedAccountProductHistoryPagePresenter;

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const listingSlug = $derived(overview?.entry.slug ?? '');

	let deleteModalOpen = $state(false);
	let postPendingDelete = $state<DeleteListedPostModalDataViewModel | null>(null);
	let deleteModalStatus = $state<ActionVerificationModalStatus>(
		ActionVerificationModalStatus.UNKNOWN
	);

	const headerVm = $derived(
		pagePresenter.historyHeaderVm({
			listingSlug,
			overview,
			productVm: pagePresenter.productVm,
			overviewEntryId: overview?.entry.id
		})
	);

	$effect(() => {
		void listingSlug;
		void workspaceId;
		void pagePresenter.loadHistory({ listingSlug, workspaceId });
	});

	function openRemovePostModal(post: LaunchShowcaseProductPostViewModel): void {
		if (!workspaceId) return;
		const data = pagePresenter.buildDeleteListedPostModalData({
			post,
			workspaceId,
			entryId: headerVm.entryId
		});
		if (!data) return;
		postPendingDelete = data;
		deleteModalOpen = true;
	}

	async function executeDeleteListedPost(
		data: unknown
	): Promise<{ success: boolean; message: string }> {
		deleteModalStatus = ActionVerificationModalStatus.SUBMITTING;
		const result = await pagePresenter.deleteListedPost(data as DeleteListedPostModalDataViewModel);
		if (!result.success) {
			deleteModalStatus = ActionVerificationModalStatus.UNKNOWN;
		} else {
			deleteModalStatus = ActionVerificationModalStatus.SUBMITTED;
		}
		return result;
	}

	function handleDeleteListedPostSuccess(): void {
		postPendingDelete = null;
		deleteModalStatus = ActionVerificationModalStatus.UNKNOWN;
		void pagePresenter.loadHistory({ listingSlug, workspaceId });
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
	{#if headerVm.canAddPost && headerVm.addPostHref}
		<Button href={headerVm.addPostHref} variant="primary" size="sm" class="shrink-0">
			List another post
		</Button>
	{/if}
</div>

{#if pagePresenter.loading}
	<p class="mt-4 text-sm text-base-content/70">Loading…</p>
{:else if !pagePresenter.productVm || pagePresenter.productVm.postGroups.length === 0}
	<p class="mt-4 text-sm text-base-content/70">No post groups yet.</p>
{:else}
	<ul class="mt-4 flex flex-col gap-3">
		{#each pagePresenter.productVm!.postGroups as group (group.id)}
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