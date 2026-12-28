<script lang="ts">
	import { page } from '$app/state';

	import {
		launchShowcaseProductUpdateComposeFormSchema,
		launchShowcaseProductUpdateEditFormSchema,
		type LaunchShowcaseProductUpdateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { launchShowcaseProductUpdatesPresenter } from '$lib/launch-showcase/LaunchShowcaseProductUpdates.presenter.svelte';
	import {
		buildLiveProductHref,
		isLaunchShowcaseListingPublic
	} from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import LaunchShowcaseProductUpdateRichText from '$lib/ui/components/launch-showcase/LaunchShowcaseProductUpdateRichText.svelte';
	import RichHtmlField from '$lib/ui/components/rich-text/RichHtmlField.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { formatPassedTime } from '$lib/ui/helpers/common';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { toast } from '$lib/ui/sonner';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { url } from '$lib/utils/path';

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const listingSlug = $derived(page.params.listingSlug ?? '');
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const entryId = $derived(overview?.entry.id ?? '');
	const entryStatus = $derived(overview?.entry.status);
	const isApproved = $derived(entryStatus != null && isLaunchShowcaseListingPublic(entryStatus));

	const updatesPresenter = launchShowcaseProductUpdatesPresenter;
	const pageVm = $derived(updatesPresenter.pageVm);
	const updates = $derived(pageVm?.updates ?? []);

	let composeTitle = $state('');
	let composeBody = $state('');
	let captureMetrics = $state(true);

	let editingUpdateId = $state<string | null>(null);
	let editTitle = $state('');
	let editBody = $state('');

	const publicUpdatesHref = $derived(
		isApproved ? url(`${buildLiveProductHref(listingSlug)}#product-updates`) : null
	);

	$effect(() => {
		const slug = listingSlug.trim().toLowerCase();
		if (!slug || !isApproved) return;
		void updatesPresenter.load(slug, { listQuery: null });
	});

	function resetCompose() {
		composeTitle = '';
		composeBody = '';
		captureMetrics = true;
	}

	async function publishUpdate() {
		if (!workspaceId || !entryId) {
			toast.error('Workspace or listing not ready.');
			return;
		}
		const parsed = launchShowcaseProductUpdateComposeFormSchema.safeParse({
			title: composeTitle,
			body: composeBody,
			captureMetricsSnapshot: captureMetrics
		});
		if (!parsed.success) {
			toast.error(parsed.error.issues.map((i) => i.message).join(' '));
			return;
		}
		const ok = await updatesPresenter.publishUpdate({
			entryId,
			organizationId: workspaceId,
			slug: listingSlug,
			title: parsed.data.title,
			body: parsed.data.body,
			captureMetricsSnapshot: parsed.data.captureMetricsSnapshot
		});
		if (ok) {
			resetCompose();
		}
	}

	function startEdit(update: LaunchShowcaseProductUpdateViewModel) {
		editingUpdateId = update.id;
		editTitle = update.title ?? '';
		editBody = update.body;
	}

	function cancelEdit() {
		editingUpdateId = null;
		editTitle = '';
		editBody = '';
	}

	async function saveEdit(updateId: string) {
		const parsed = launchShowcaseProductUpdateEditFormSchema.safeParse({
			title: editTitle,
			body: editBody
		});
		if (!parsed.success) {
			toast.error(parsed.error.issues.map((i) => i.message).join(' '));
			return;
		}
		const ok = await updatesPresenter.saveUpdate(listingSlug, updateId, {
			title: parsed.data.title,
			body: parsed.data.body
		});
		if (ok) {
			cancelEdit();
		}
	}

	async function deleteUpdate(updateId: string) {
		if (!confirm('Remove this update from your public page?')) return;
		await updatesPresenter.removeUpdate(listingSlug, updateId);
		if (editingUpdateId === updateId) {
			cancelEdit();
		}
	}
</script>

<h2 class="text-lg font-semibold">Product updates</h2>
<p class="mt-1 text-sm text-base-content/70">
	Timeline posts for people who follow your listing. They appear on the public
	<strong>Updates</strong> tab and notify followers in-app (no email). This is separate from the
	Overview changelog.
</p>
{#if publicUpdatesHref}
	<p class="mt-2 text-sm">
		<InternalLink href={publicUpdatesHref} class="text-primary">View public Updates tab</InternalLink>
	</p>
{/if}

{#if !isApproved}
	<p class="mt-4 rounded-lg border border-base-300 bg-base-200/60 px-3 py-2 text-sm text-base-content/80">
		Publish updates after your listing is approved ({entryStatus ?? 'loading…'}). Use
		<strong>Changelog</strong> for overview release notes until then.
	</p>
{:else}
	<section class="mt-6 rounded-lg border border-base-300 bg-base-200/40 p-4" aria-labelledby="compose-update-heading">
		<h3 id="compose-update-heading" class="text-sm font-semibold">Post an update</h3>
		<label class="mt-3 block text-xs font-medium text-base-content/70" for="update-title">
			Title <span class="font-normal text-base-content/50">(optional)</span>
		</label>
		<input
			id="update-title"
			type="text"
			class="input input-bordered mt-1 w-full"
			bind:value={composeTitle}
			maxlength={200}
			placeholder="e.g. v2.0 shipped"
		/>
		<p class="mt-3 text-xs font-medium text-base-content/70" id="update-body-label">Body</p>
		<RichHtmlField
			class="mt-1"
			textareaId="update-body"
			value={composeBody}
			onChange={(html) => {
				composeBody = html;
			}}
			enableInlineImages={false}
			enableLinks={false}
			placeholder="What should followers know?"
		/>
		<label class="mt-3 flex cursor-pointer items-center gap-2 text-sm text-base-content/80">
			<input type="checkbox" class="checkbox checkbox-sm" bind:checked={captureMetrics} />
			Include follower and review stats on this post
		</label>
		<Button
			type="button"
			variant="primary"
			size="sm"
			class="mt-4"
			disabled={updatesPresenter.creatingUpdate}
			onclick={() => void publishUpdate()}
		>
			{updatesPresenter.creatingUpdate ? 'Publishing…' : 'Publish update'}
		</Button>
	</section>

	<section class="mt-8" aria-labelledby="published-updates-heading">
		<h3 id="published-updates-heading" class="text-sm font-semibold">
			Published updates
			{#if pageVm}
				<span class="font-normal text-base-content/60">({pageVm.totalCount})</span>
			{/if}
		</h3>

		{#if updatesPresenter.loading && !pageVm}
			<p class="mt-3 text-sm text-base-content/70">Loading…</p>
		{:else if updates.length === 0}
			<p class="mt-3 text-sm text-base-content/70">No updates yet. Your first post will notify followers.</p>
		{:else}
			<ul class="mt-4 flex flex-col gap-4">
				{#each updates as update (update.id)}
					<li class="rounded-lg border border-base-300 p-4">
						<div class="flex flex-wrap items-start justify-between gap-2">
							<div>
								{#if update.title}
									<p class="font-medium">{update.title}</p>
								{/if}
								<p class="text-xs text-base-content/60">
									{formatPassedTime(update.createdAt)}
									{#if update.updatedAt !== update.createdAt}
										· edited {formatPassedTime(update.updatedAt)}
									{/if}
									· {update.likeCount} likes · {update.commentCount} comments
								</p>
							</div>
							{#if editingUpdateId !== update.id}
								<div class="flex gap-2">
									<Button type="button" variant="ghost" size="sm" onclick={() => startEdit(update)}>
										Edit
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										class="text-error"
										disabled={updatesPresenter.deletingUpdateId === update.id}
										onclick={() => void deleteUpdate(update.id)}
									>
										{updatesPresenter.deletingUpdateId === update.id ? 'Removing…' : 'Delete'}
									</Button>
								</div>
							{/if}
						</div>

						{#if editingUpdateId === update.id}
							<div class="mt-3 space-y-3 border-t border-base-300 pt-3">
								<input
									type="text"
									class="input input-bordered w-full"
									bind:value={editTitle}
									maxlength={200}
									placeholder="Title (optional)"
									aria-label="Edit update title"
								/>
								<RichHtmlField
									value={editBody}
									onChange={(html) => {
										editBody = html;
									}}
									enableInlineImages={false}
									enableLinks={false}
									placeholder="Update body"
								/>
								<div class="flex gap-2">
									<Button
										type="button"
										variant="primary"
										size="sm"
										disabled={updatesPresenter.patchingUpdateId === update.id}
										onclick={() => void saveEdit(update.id)}
									>
										{updatesPresenter.patchingUpdateId === update.id ? 'Saving…' : 'Save'}
									</Button>
									<Button type="button" variant="ghost" size="sm" onclick={cancelEdit}>
										Cancel
									</Button>
								</div>
							</div>
						{:else}
							<LaunchShowcaseProductUpdateRichText
								html={update.body}
								class="mt-2 text-sm text-base-content/90"
							/>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}