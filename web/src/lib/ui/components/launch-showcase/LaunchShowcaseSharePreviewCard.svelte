<script lang="ts">
	import { icons } from '$data/icons';

	import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { toast } from '$lib/ui/sonner';
	import { cn } from '$lib/ui/helpers/common';
	import { copyToClipboard } from '$lib/utils/clipboard';

	type Props = {
		organizationId: string;
		entryId: string;
		entryStatus: LaunchShowcaseEntryStatus;
		/** `sidebar` sits under the listing nav (Uneed-style); `main` is a full-width overview section. */
		variant?: 'sidebar' | 'main';
	};

	let { organizationId, entryId, entryStatus, variant = 'sidebar' }: Props = $props();

	const presenter = launchShowcaseOwnerPresenter;
	const isSidebar = $derived(variant === 'sidebar');

	const shareDisabledForStatus = $derived(entryStatus === 'unpublished');
	const loading = $derived(presenter.previewShareLoading);
	const busy = $derived(presenter.previewShareBusy);
	const enabled = $derived(presenter.previewShareEnabled);
	const previewUrl = $derived(presenter.previewShareUrl);
	const showUrlField = $derived(Boolean(previewUrl));

	$effect(() => {
		const orgId = organizationId;
		const id = entryId;
		if (!orgId || !id || shareDisabledForStatus) {
			presenter.clearPreviewShareState();
			return;
		}
		void presenter.loadPreviewShareStatus(orgId, id);
	});

	async function copyPreviewUrl(): Promise<void> {
		const url = previewUrl;
		if (!url) {
			toast.error('Generate a new link to copy the URL.');
			return;
		}
		const ok = await copyToClipboard(url);
		if (ok) toast.success('Preview link copied.');
		else toast.error('Could not copy to clipboard.');
	}

	function openPreviewUrl(): void {
		const url = previewUrl;
		if (!url) {
			toast.error('Generate a new link to open the preview.');
			return;
		}
		if (typeof window === 'undefined') return;
		window.open(url, '_blank', 'noopener,noreferrer');
	}
</script>

<section
	class={cn(
		isSidebar
			? 'mt-5 border-t border-base-content/10 pt-5'
			: 'mt-8 rounded-xl border border-base-300 bg-base-100 p-5'
	)}
	aria-labelledby="launch-showcase-share-preview-heading"
>
	<div class="flex items-start gap-2">
		<AbstractIcon
			name={icons.Link.name}
			class="mt-0.5 size-4 shrink-0 text-primary"
			width="16"
			height="16"
			aria-hidden="true"
		/>
		<div class="min-w-0 flex-1">
			<h3
				id="launch-showcase-share-preview-heading"
				class={cn('font-semibold text-base-content', isSidebar ? 'text-sm' : 'text-base')}
			>
				Share a preview
			</h3>
			<p class="mt-1 text-xs leading-relaxed text-base-content/70">
				Get feedback before you launch. Anyone with the link sees your page as it will look, with no
				product listing. Preview links are not indexed.
			</p>
		</div>
	</div>

	{#if shareDisabledForStatus}
		<p class="mt-3 text-xs text-base-content/60">
			Unpublished listings cannot use share preview. Submit or restore the listing first.
		</p>
	{:else if loading && !enabled && !previewUrl}
		<p class="mt-3 text-xs text-base-content/60">Loading preview link settings…</p>
	{:else if !enabled}
		<div class="mt-3">
			<Button
				type="button"
				variant="primary"
				size="sm"
				class="w-full {isSidebar ? '' : 'sm:w-auto'}"
				disabled={busy}
				onclick={() => void presenter.createOrRotatePreviewShare(organizationId, entryId)}
			>
				Create a preview link
			</Button>
		</div>
	{:else}
		<div class="mt-3 space-y-3">
			{#if showUrlField}
				<div
					class="flex items-center gap-1 rounded-lg border border-base-content/15 bg-base-100 px-2 py-1.5"
				>
					<input
						type="text"
						class="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-base-content outline-none"
						readonly
						value={previewUrl}
						aria-label="Share preview URL"
					/>
					<button
						type="button"
						class="btn btn-ghost btn-xs btn-square shrink-0 text-base-content/70 hover:text-base-content"
						title="Copy link"
						disabled={busy}
						onclick={() => void copyPreviewUrl()}
					>
						<AbstractIcon name={icons.Copy.name} class="size-4" width="16" height="16" />
					</button>
				</div>
			{:else}
				<p class="text-xs text-base-content/70">
					A preview link is active. Generate a <strong class="font-medium">New link</strong> to copy
					the URL — the token is only shown once.
				</p>
			{/if}

			<div class="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium">
				<button
					type="button"
					class="inline-flex items-center gap-1 text-primary hover:underline disabled:opacity-50"
					disabled={busy || !previewUrl}
					onclick={openPreviewUrl}
				>
					<AbstractIcon name={icons.Link.name} class="size-3.5" width="14" height="14" />
					Open
				</button>
				<button
					type="button"
					class="inline-flex items-center gap-1 text-base-content/80 hover:text-base-content hover:underline disabled:opacity-50"
					disabled={busy}
					onclick={() => void presenter.createOrRotatePreviewShare(organizationId, entryId)}
				>
					<AbstractIcon name={icons.RefreshCw.name} class="size-3.5" width="14" height="14" />
					New link
				</button>
				<button
					type="button"
					class="inline-flex items-center gap-1 text-error hover:underline disabled:opacity-50"
					disabled={busy}
					onclick={() => void presenter.disablePreviewShare(organizationId, entryId)}
				>
					<AbstractIcon name={icons.Ban.name} class="size-3.5" width="14" height="14" />
					Turn off
				</button>
			</div>
		</div>
	{/if}
</section>