<script lang="ts">
	import type { MediaLibraryItemViewModel } from '$lib/medias/GetMedia.presenter.svelte';
	import type { PostMediaProgrammerModel } from '$lib/posts';

	import { isVideoMediaPath, publicUrlForMediaStorageKey, formatBytes } from '$lib/medias';
	import { composerMediaItemSupportsSettings } from '$lib/posts/utils/composer/composerMediaSettings';
	import {
		attachComposerMediaFromFiles,
		attachComposerMediaFromLocalFiles,
		filesFromDataTransfer,
		postMediaStripPreviewUrl,
		revokeLocalMediaPreviewUrl
	} from '$lib/posts/utils/composer/mediaDrop';
	import { icons } from '$data/icons';
	import { toast } from '$lib/ui/sonner';

	import BlobOrHrefImg from '$lib/ui/media-files/BlobOrHrefImg.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import MediaLibraryUploadOverlay from '$lib/ui/components/media/MediaLibraryUploadOverlay.svelte';

	type Props = {
		mediaVm?: MediaLibraryItemViewModel;
		onOpen?: (mediaVm: MediaLibraryItemViewModel) => void;
		onDelete?: (mediaVm: MediaLibraryItemViewModel) => void;
		onSettings?: (mediaVm: MediaLibraryItemViewModel) => void;
		organizationId?: string;
		deleting?: boolean;
		items?: PostMediaProgrammerModel[];
		disabled?: boolean;
		uploadUid?: string;
		publishDateIso?: string | null;
		maxMediaItems?: number | null;
		/** Public tool composer: attach as local `blob:` previews, never upload. */
		guestMode?: boolean;
		/** Signed-in composer: open alt / video poster settings for strip item at index. */
		onOpenComposerMediaSettings?: (index: number) => void;
		/** X articles: insert strip image into the HTML body. */
		onInsertInlineImageInBody?: (index: number) => void;
	};

	let {
		mediaVm,
		onOpen,
		onDelete,
		onSettings,
		deleting = false,
		items = $bindable([]),
		disabled = false,
		uploadUid = '',
		publishDateIso = null,
		maxMediaItems = null,
		guestMode = false,
		onOpenComposerMediaSettings,
		onInsertInlineImageInBody
	}: Props = $props();

	let previewUrl = $state('');
	type UploadPhase = 'idle' | 'encoding' | 'uploading';
	let uploadBusy = $state(false);
	let uploadPhase = $state<UploadPhase>('idle');
	let barPercent = $state(0);
	let uploadDetailLine = $state('');
	let dragOver = $state(false);
	const mediaAtCap = $derived(maxMediaItems != null && items.length >= maxMediaItems);
	const noDrag = $derived(mediaAtCap);

	const isLibraryMode = $derived(Boolean(mediaVm));
	const previewUrls = $derived(items.map((row) => postMediaStripPreviewUrl(row)));
	const composerSettingsEnabled = $derived(
		!guestMode && typeof onOpenComposerMediaSettings === 'function'
	);
	const isImage = $derived(mediaVm?.kind === 'image');
	const isVideo = $derived(mediaVm?.kind === 'video');
	const isPreviewable = $derived(isImage || isVideo);
	/** Saved poster path: grid should show this image, not the first frame of the video file. */
	const videoUsesPosterImage = $derived(Boolean(isVideo && mediaVm?.thumbnail));
	const kindLabel = $derived(
		mediaVm?.kind === 'document'
			? 'PDF'
			: mediaVm?.kind === 'audio'
				? 'Audio'
				: mediaVm?.kind === 'other'
					? 'File'
					: mediaVm?.kind
						? mediaVm.kind.charAt(0).toUpperCase() + mediaVm.kind.slice(1)
						: ''
	);

	function removeAt(index: number) {
		const row = items[index];
		revokeLocalMediaPreviewUrl(row?.localPreviewUrl);
		revokeLocalMediaPreviewUrl(row?.thumbnailLocalPreviewUrl);
		items = items.filter((_, i) => i !== index);
	}

	function move(from: number, to: number) {
		if (to < 0 || to >= items.length) return;
		const next = [...items];
		const [row] = next.splice(from, 1);
		next.splice(to, 0, row);
		items = next;
	}

	async function uploadFiles(files: FileList | File[] | null) {
		if (mediaAtCap) return;
		const list =
			files == null ? [] : files instanceof FileList ? Array.from(files) : files;
		if (!list.length || disabled || uploadBusy) return;
		if (guestMode) {
			const batch = attachComposerMediaFromLocalFiles({ files: list });
			if (!batch.ok) {
				toast.error(batch.message);
				return;
			}
			items = [...items, ...batch.items];
			if (batch.items.length) {
				toast.success(
					batch.items.length === 1 ? 'Media attached.' : `${batch.items.length} items attached.`
				);
			}
			return;
		}
		uploadBusy = true;
		uploadPhase = 'uploading';
		barPercent = 0;
		uploadDetailLine = '';
		try {
			const batch = await attachComposerMediaFromFiles({
				files: list,
				uploadUid,
				publishDateIso,
				onProgress: ({ bytesUploaded, bytesTotal }) => {
					uploadPhase = 'uploading';
					barPercent =
						bytesTotal > 0
							? Math.min(100, Math.round((bytesUploaded / bytesTotal) * 100))
							: 0;
					uploadDetailLine = `${formatBytes(bytesUploaded)} of ${formatBytes(bytesTotal)}`;
				}
			});
			if (!batch.ok) {
				toast.error(batch.message);
				return;
			}
			items = [...items, ...batch.items];
			if (batch.items.length) {
				toast.success(
					batch.items.length === 1 ? 'Media attached.' : `${batch.items.length} items attached.`
				);
			}
		} finally {
			uploadBusy = false;
			uploadPhase = 'idle';
			barPercent = 0;
			uploadDetailLine = '';
		}
	}

	/** Accept dropped or pasted files from a parent drop zone (e.g. the full composer editor). */
	export async function ingestFiles(files: FileList | File[] | null | undefined) {
		if (!files) return;
		await uploadFiles(files instanceof FileList ? files : files);
	}

	export function isUploadBusy(): boolean {
		return uploadBusy;
	}

	function onDropZoneDrop(e: DragEvent) {
		e.preventDefault();
		e.stopPropagation();
		dragOver = false;
		if (noDrag) return;
		if (disabled || uploadBusy) return;
		void uploadFiles(filesFromDataTransfer(e.dataTransfer));
	}

	$effect(() => {
		if (!mediaVm) {
			previewUrl = '';
			return;
		}

		if (mediaVm.kind === 'video' && mediaVm.thumbnail) {
			const raw = mediaVm.thumbnail.trim();
			const base =
				mediaVm.thumbnailPublicUrl?.trim()
					? mediaVm.thumbnailPublicUrl
					: raw.startsWith('http://') || raw.startsWith('https://')
						? raw
						: publicUrlForMediaStorageKey(raw);
			const sep = base.includes('?') ? '&' : '?';
			previewUrl =
				mediaVm.thumbnailTimestamp != null ? `${base}${sep}thumbTs=${mediaVm.thumbnailTimestamp}` : base;
			return;
		}

		previewUrl = mediaVm.publicUrl?.trim() ? mediaVm.publicUrl : publicUrlForMediaStorageKey(mediaVm.path);
	});
</script>

<MediaLibraryUploadOverlay
	uploadBusy={uploadPhase !== 'idle'}
	{uploadPhase}
	{barPercent}
	{uploadDetailLine}
/>

{#if isLibraryMode && mediaVm}
	<div class="group relative overflow-hidden rounded-lg border border-base-300/70 bg-base-100 shadow-sm">
		<button
			type="button"
			class="relative aspect-square w-full overflow-hidden bg-base-200 text-left"
			onclick={() => isPreviewable && onOpen?.(mediaVm)}
			disabled={!isPreviewable}
		>
			{#if isImage && previewUrl}
				<img src={previewUrl} alt={mediaVm.name} class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]" loading="lazy" />
			{:else if isVideo && videoUsesPosterImage && previewUrl}
				<img
					src={previewUrl}
					alt={mediaVm.alt?.trim() || mediaVm.name}
					class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
					loading="lazy"
				/>
				<div class="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10">
					<div class="rounded-full bg-black/55 p-3 text-white">
						<AbstractIcon name={icons.ClapperBoard.name} class="size-5" width="20" height="20" />
					</div>
				</div>
			{:else if isVideo && previewUrl}
				<!-- svelte-ignore a11y_media_has_caption -->
				<video
					src={previewUrl}
					class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
					muted
					playsinline
					preload="metadata"
				></video>
				<div class="absolute inset-0 flex items-center justify-center bg-black/10">
					<div class="rounded-full bg-black/55 p-3 text-white">
						<AbstractIcon name={icons.ClapperBoard.name} class="size-5" width="20" height="20" />
					</div>
				</div>
			{:else}
				<div class="flex h-full w-full flex-col items-center justify-center gap-3 px-4 text-base-content/65">
					<AbstractIcon
						name={mediaVm.kind === 'audio' ? icons.Activity.name : icons.FileText.name}
						class="size-10"
						width="40"
						height="40"
					/>
					<div class="text-xs font-medium uppercase tracking-[0.2em]">
						{kindLabel}</div>
				</div>
			{/if}

			<div
				class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent px-2 py-2 text-white sm:px-2.5 sm:py-2.5"
			>
				<div class="truncate text-[11px] font-medium leading-tight sm:text-xs">
					{mediaVm.name}</div>
			</div>
		</button>

		<div class="absolute top-3 right-3 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
			{#if isPreviewable}
				<button
					type="button"
					class="flex h-9 w-9 items-center justify-center rounded-full bg-base-100/95 text-base-content shadow-sm"
					onclick={() => onOpen?.(mediaVm)}
					aria-label="Preview media"
				>
					<AbstractIcon name={icons.Eye.name} class="size-4" width="16" height="16" />
				</button>
			{/if}
			{#if onSettings}
				<button
					type="button"
					class="flex h-9 w-9 items-center justify-center rounded-full bg-base-100/95 text-base-content shadow-sm"
					onclick={(e) => {
						e.stopPropagation();
						onSettings(mediaVm);
					}}
					aria-label="Media details"
				>
					<AbstractIcon name={icons.Settings.name} class="size-4" width="16" height="16" />
				</button>
			{/if}
			<button
				type="button"
				class="flex h-9 w-9 items-center justify-center rounded-full bg-base-100/95 text-red-500 shadow-sm"
				onclick={() => onDelete?.(mediaVm)}
				disabled={deleting}
				aria-label="Delete media"
			>
				{#if deleting}
					<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
				{:else}
					<AbstractIcon name={icons.Trash.name} class="size-4" width="16" height="16" />
				{/if}
			</button>
		</div>
	</div>
{:else}
	<div class="flex flex-col gap-2">
		{#if items.length > 0}
			<div class="flex flex-wrap gap-2.5 px-0.5">
				{#each items as m, index (m.id)}
					{@const previewSrc = previewUrls[index]}
					{@const isVideo = isVideoMediaPath(m.path)}
					{@const videoUsesPoster = Boolean(isVideo && m.thumbnail?.trim())}
					{@const settingsAvailable =
						composerSettingsEnabled &&
						composerMediaItemSupportsSettings(m) &&
						!disabled}
					<div
						class="border-base-300 bg-base-200/40 group relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border"
					>
						{#if settingsAvailable}
							<button
								type="button"
								class="absolute inset-0 z-0 h-full w-full"
								onclick={() => onOpenComposerMediaSettings?.(index)}
								aria-label="Media details"
							>
								{#if isVideo && !videoUsesPoster}
									<!-- svelte-ignore a11y_media_has_caption -->
									<video
										src={previewSrc}
										class="h-full w-full object-cover"
										muted
										playsinline
										preload="metadata"
									></video>
								{:else}
									<BlobOrHrefImg
										href={previewSrc}
										alt={m.alt?.trim() || ''}
										class="h-full w-full object-cover"
										loading="lazy"
									/>
								{/if}
							</button>
						{:else if isVideo}
							<!-- svelte-ignore a11y_media_has_caption -->
							<video
								src={previewSrc}
								class="h-full w-full object-cover"
								muted
								playsinline
								preload="metadata"
							></video>
						{:else}
							<BlobOrHrefImg
								href={previewSrc}
								alt=""
								class="h-full w-full object-cover"
								loading="lazy"
							/>
						{/if}
						{#if isVideo}
							<div
								class="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center bg-black/15"
							>
								<div class="rounded-full bg-black/55 p-1 text-white">
									<AbstractIcon
										name={icons.ClapperBoard.name}
										class="size-3"
										width="12"
										height="12"
									/>
								</div>
							</div>
						{/if}
						<div class="absolute top-1 left-1 z-[2] flex flex-col gap-0.5">
							<button
								type="button"
								class="bg-primary text-primary-content ring-base-100 flex h-6 w-6 items-center justify-center rounded-sm text-[10px] leading-none shadow-sm ring-2 hover:bg-primary/90 disabled:opacity-40"
								disabled={disabled || index === 0}
								onclick={() => move(index, index - 1)}
								aria-label="Move up"
							>
								<AbstractIcon name={icons.ChevronUp.name} class="size-4" width="16" height="16" />
							</button>
							<button
								type="button"
								class="bg-primary text-primary-content ring-base-100 flex h-6 w-6 items-center justify-center rounded-sm text-[10px] leading-none shadow-sm ring-2 hover:bg-primary/90 disabled:opacity-40"
								disabled={disabled || index === items.length - 1}
								onclick={() => move(index, index + 1)}
								aria-label="Move down"
							>
								<AbstractIcon name={icons.ChevronDown.name} class="size-4" width="16" height="16" />
							</button>
						</div>
						{#if typeof onInsertInlineImageInBody === 'function' && !isVideo}
							<button
								type="button"
								class="bg-base-100/95 text-base-content ring-base-100 absolute bottom-1 left-1 z-[2] flex h-6 w-6 items-center justify-center rounded-full shadow-sm ring-2 hover:bg-base-100"
								disabled={disabled}
								onclick={(e) => {
									e.stopPropagation();
									onInsertInlineImageInBody(index);
								}}
								aria-label="Insert in article body"
								title="Insert in article body"
							>
								<AbstractIcon name={icons.Image.name} class="size-3.5" width="14" height="14" />
							</button>
						{/if}
						{#if settingsAvailable}
							<button
								type="button"
								class="bg-primary text-primary-content ring-base-100 absolute bottom-1 right-1 z-[2] flex h-6 w-6 items-center justify-center rounded-full shadow-sm ring-2 hover:bg-primary/90"
								disabled={disabled}
								onclick={(e) => {
									e.stopPropagation();
									onOpenComposerMediaSettings?.(index);
								}}
								aria-label="Media details"
							>
								<AbstractIcon name={icons.Settings.name} class="size-3.5" width="14" height="14" />
							</button>
						{/if}
						<button
							type="button"
							class="bg-primary text-primary-content ring-base-100 absolute -top-1.5 -right-1.5 z-[2] flex h-6 w-6 items-center justify-center rounded-full shadow-sm ring-2 hover:bg-primary/90"
							disabled={disabled}
							onclick={() => removeAt(index)}
							aria-label="Remove media"
						>
							<AbstractIcon name={icons.X2.name} class="size-4" width="16" height="16" />
						</button>
					</div>
				{/each}
			</div>
		{/if}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="border-base-300/80 flex min-h-10 flex-wrap items-center gap-2.5 border-t px-0.5 pt-2.5 text-sm leading-relaxed text-base-content/70"
			ondragover={(e) => {
				e.preventDefault();
				if (noDrag) return;
				if (!disabled) dragOver = true;
			}}
			ondragleave={() => (dragOver = false)}
			ondrop={onDropZoneDrop}
		>
			{#if noDrag}
				<span class="text-base-content/60">
					{maxMediaItems === 1
						? 'Adding another attachment isn’t supported for the selected network(s).'
						: `You can attach up to ${maxMediaItems} items for the selected network(s).`}
				</span>
			{:else if dragOver}
				<span class="text-primary shrink-0" aria-hidden="true">
					<AbstractIcon name={icons.Images.name} class="size-8" width="32" height="32" />
				</span>
				<span class="text-primary font-semibold">
					Drop images or videos here to attach
				</span>
			{:else}
				<span class="text-primary shrink-0" aria-hidden="true">
					<AbstractIcon name={icons.Images.name} class="size-8" width="32" height="32" />
				</span>
				<span>
					{#if guestMode}
						Drag and drop images or videos here. Previews stay on this device.
					{:else}
						Drag and drop images or videos here, or use the icons on the editor.
					{/if}
				</span>
			{/if}
		</div>
	</div>
{/if}
