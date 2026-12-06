<script lang="ts">
	import type {
		XArticleCover,
		XArticleStatus,
		XPostType,
		XReplySetting
	} from '$lib/ui/components/posts/providers/provider.types';

	import ProviderHttpUrlInput from '$lib/ui/components/posts/providers/ProviderHttpUrlInput.svelte';
	import { normalizeXCommunityUrlInput } from '$lib/utils/normalizeHttpUrlInput';

	import { icons } from '$data/icons';
	import { DEFERRED_PROVIDER_COVER_HINT } from '$lib/posts/utils/composer/deferredProviderCover';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import MediaLibraryModal from '$lib/ui/components/media/MediaLibraryModal.svelte';
	import { Dropzone } from '$lib/ui/dropzone';
	import { toast } from '$lib/ui/sonner';

	const X_COVER_MAX_BYTES = 5 * 1024 * 1024;

	type Props = {
		postType?: XPostType;
		articleTitle?: string;
		articleStatus?: XArticleStatus | '';
		articleCover?: XArticleCover | undefined;
		whoCanReplyPost?: XReplySetting | '';
		communityUrl?: string;
		madeWithAi?: boolean;
		paidPartnership?: boolean;
		organizationId?: string | null;
		uploadUid?: string;
		disabled?: boolean;
		deferredCoverPreviewUrl?: string | null;
		onStageDeferredCover?: (file: File) => void;
		onClearDeferredCover?: () => void;
	};

	let {
		postType = $bindable('post'),
		articleTitle = $bindable(''),
		articleStatus = $bindable<XArticleStatus | ''>(''),
		articleCover = $bindable<XArticleCover | undefined>(undefined),
		whoCanReplyPost = $bindable(''),
		communityUrl = $bindable(''),
		madeWithAi = $bindable(false),
		paidPartnership = $bindable(false),
		organizationId = null,
		uploadUid = '',
		disabled = false,
		deferredCoverPreviewUrl = null,
		onStageDeferredCover = undefined,
		onClearDeferredCover = undefined
	}: Props = $props();

	const isArticle = $derived(postType === 'article');

	let mediaLibraryOpen = $state(false);
	let dropzoneFiles = $state<FileList | null>(null);

	const hasDeferredCover = $derived(Boolean(deferredCoverPreviewUrl?.trim()));
	const hasCommittedCover = $derived(Boolean(articleCover?.path?.trim()));

	function normalizeCommunityUrlOnBlur() {
		const trimmed = communityUrl.trim();
		if (!trimmed) return;
		const normalized = normalizeXCommunityUrlInput(trimmed);
		if (normalized !== communityUrl) communityUrl = normalized;
	}

	const replyOptions: { value: XReplySetting | ''; label: string }[] = [
		{ value: '', label: 'Everyone (default)' },
		{ value: 'following', label: 'Accounts you follow' },
		{ value: 'mentionedUsers', label: 'Accounts you mention' },
		{ value: 'subscribers', label: 'Subscribers only' },
		{ value: 'verified', label: 'Verified accounts only' }
	];

	const articleStatusOptions: { value: XArticleStatus; label: string }[] = [
		{ value: 'draft', label: 'Save as draft on X' },
		{ value: 'published', label: 'Publish immediately' }
	];

	function onPostTypeChange(event: Event) {
		const raw = (event.currentTarget as HTMLSelectElement).value;
		postType = raw === 'article' ? 'article' : 'post';
		if (postType !== 'article') {
			articleTitle = '';
			articleStatus = '';
			articleCover = undefined;
			onClearDeferredCover?.();
		} else if (!articleStatus) {
			articleStatus = 'draft';
		}
	}

	function validateCoverFile(file: File): string | null {
		if (!file.type.toLowerCase().startsWith('image/')) {
			return 'Cover image must be an image file.';
		}
		if (file.type.toLowerCase() === 'image/gif') {
			return 'GIF covers are not supported on X articles.';
		}
		if (file.size > X_COVER_MAX_BYTES) {
			return 'Cover image must be 5 MB or smaller.';
		}
		return null;
	}

	function ingestCoverFiles(files: FileList | null) {
		if (!files?.length || disabled) return;
		const file = files[0];
		const validationError = validateCoverFile(file);
		if (validationError) {
			toast.error(validationError);
			return;
		}
		if (!onStageDeferredCover) {
			toast.error('Cover attach is not available in this preview.');
			return;
		}
		onClearDeferredCover?.();
		articleCover = undefined;
		onStageDeferredCover(file);
		toast.success('Cover image ready — save draft or schedule to upload.');
		dropzoneFiles = null;
	}

	function removeCover() {
		articleCover = undefined;
		onClearDeferredCover?.();
	}
</script>

<div class="space-y-4">
	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="x-post-type">Post type</label>
		<select
			id="x-post-type"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			value={postType}
			onchange={onPostTypeChange}
			{disabled}
		>
			<option value="post">Post (tweet)</option>
			<option value="article">Article (X Premium)</option>
		</select>
		{#if isArticle}
			<p class="text-xs text-base-content/50">
				Long-form articles require X Premium. Body uses the HTML editor with images only.
			</p>
		{/if}
	</div>

	{#if isArticle}
		<div class="space-y-1">
			<label class="text-xs font-medium text-base-content/70" for="x-article-title">Article title</label>
			<input
				id="x-article-title"
				type="text"
				class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
				placeholder="Title shown on X"
				bind:value={articleTitle}
				{disabled}
			/>
		</div>

		<div class="space-y-1">
			<label class="text-xs font-medium text-base-content/70" for="x-article-status">Article status</label>
			<select
				id="x-article-status"
				class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
				bind:value={articleStatus}
				{disabled}
			>
				<option value="" disabled>Select draft or published</option>
				{#each articleStatusOptions as option (option.value)}
					<option value={option.value}>{option.label}</option>
				{/each}
			</select>
		</div>

		<div class="space-y-2">
			<div class="text-xs font-medium text-base-content/70">Cover image (optional)</div>
			{#if hasDeferredCover || hasCommittedCover}
				{#if deferredCoverPreviewUrl?.trim()}
					<div class="overflow-hidden rounded-lg border border-base-300 bg-base-200/40">
						<img
							src={deferredCoverPreviewUrl}
							alt="Article cover preview"
							class="max-h-40 w-full object-cover"
						/>
					</div>
					<p class="text-xs text-base-content/55">{DEFERRED_PROVIDER_COVER_HINT}</p>
				{:else if articleCover?.path}
					<p class="text-xs text-base-content/60 break-all">{articleCover.path}</p>
				{/if}
				<button
					type="button"
					class="text-xs text-error hover:underline"
					onclick={removeCover}
					{disabled}
				>
					Remove cover
				</button>
			{:else}
				<Dropzone
					accept="image/jpeg,image/png,image/webp"
					bind:files={dropzoneFiles}
					disabled={disabled}
					class="border-primary/25 hover:border-primary/40 bg-base-200/50 h-36 min-h-32 cursor-pointer border-dashed disabled:cursor-not-allowed disabled:opacity-50"
					onChange={(e) => {
						const input = e.currentTarget as HTMLInputElement;
						ingestCoverFiles(input.files);
						input.value = '';
					}}
					onDrop={(e) => {
						const list = e.dataTransfer?.files ?? null;
						ingestCoverFiles(list);
					}}
				>
					<div
						class="text-base-content/80 pointer-events-none flex flex-col items-center gap-2 px-4 text-center"
					>
						<span class="relative inline-flex size-10 items-center justify-center text-primary">
							<AbstractIcon name={icons.Images.name} class="size-10" width="40" height="40" />
						</span>
						<div class="space-y-1">
							<p class="text-sm font-medium">Drag and drop a cover image here</p>
							<p class="text-base-content/60 text-xs">JPEG or PNG, max 5 MB</p>
							<p class="text-base-content/50 text-[11px]">{DEFERRED_PROVIDER_COVER_HINT}</p>
						</div>
					</div>
				</Dropzone>
				<div class="flex items-center gap-3">
					<div class="bg-base-300 h-px flex-1"></div>
					<span class="text-base-content/50 text-xs">or</span>
					<div class="bg-base-300 h-px flex-1"></div>
				</div>
				<button
					type="button"
					class="border-base-300 bg-base-100 hover:bg-base-200 w-full rounded-md border px-3 py-2 text-sm"
					onclick={() => (mediaLibraryOpen = true)}
					{disabled}
				>
					Choose from media library
				</button>
			{/if}
		</div>
	{:else}
		<div class="space-y-1">
			<label class="text-xs font-medium text-base-content/70" for="x-who-can-reply">
				Who can reply
			</label>
			<select
				id="x-who-can-reply"
				class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
				bind:value={whoCanReplyPost}
				{disabled}
			>
				{#each replyOptions as option (option.value)}
					<option value={option.value}>{option.label}</option>
				{/each}
			</select>
		</div>

		<div class="space-y-1">
			<label class="text-xs font-medium text-base-content/70" for="x-community-url">
				Post to a community, URL ex. https://x.com/i/communities/123456789 (optional)
			</label>
			<ProviderHttpUrlInput
				id="x-community-url"
				placeholder="https://x.com/i/communities/123456789"
				bind:value={communityUrl}
				onblur={normalizeCommunityUrlOnBlur}
			/>
			<p class="text-xs text-base-content/50">Post into an X community.</p>
		</div>

		<label class="flex items-center gap-2 text-sm text-base-content/80">
			<input type="checkbox" class="checkbox checkbox-primary checkbox-sm" bind:checked={madeWithAi} />
			Made with AI
		</label>

		<label class="flex items-center gap-2 text-sm text-base-content/80">
			<input
				type="checkbox"
				class="checkbox checkbox-primary checkbox-sm"
				bind:checked={paidPartnership}
			/>
			Paid partnership
		</label>
	{/if}
</div>

<MediaLibraryModal
	bind:open={mediaLibraryOpen}
	{organizationId}
	{disabled}
	mediaLocked={true}
	maxAttachBytes={X_COVER_MAX_BYTES}
	onAttach={(items) => {
		const first = items[0];
		if (first?.path) {
			onClearDeferredCover?.();
			articleCover = { path: first.path };
		}
		mediaLibraryOpen = false;
	}}
/>