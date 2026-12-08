<script lang="ts">
	import type {
		DevtoAiDisclosureLevel,
		DevtoArticleStatus,
		DevtoOrganizationOption,
		DevtoTagOption
	} from '$lib/ui/components/posts/providers/provider.types';

	import { untrack } from 'svelte';

	import ProviderHttpUrlInput from '$lib/ui/components/posts/providers/ProviderHttpUrlInput.svelte';
	import { normalizeHttpUrlInputIfLikely } from '$lib/utils/normalizeHttpUrlInput';

	import { icons } from '$data/icons';
	import { integrationsRepository } from '$lib/integrations';
	import { DEFERRED_PROVIDER_COVER_HINT } from '$lib/posts/utils/composer/deferredProviderCover';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import MediaLibraryModal from '$lib/ui/components/media/MediaLibraryModal.svelte';
	import DevtoTags from '$lib/ui/components/posts/providers/devto/DevtoTags.svelte';
	import { Dropzone } from '$lib/ui/dropzone';
	import { toast } from '$lib/ui/sonner';

	const DEVTO_COVER_MAX_BYTES = 2 * 1024 * 1024;
	const LIVE_INTEGRATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
	const LANDING_MOCK_ORGANIZATIONS: DevtoOrganizationOption[] = [
		{ id: 1, name: 'OpenQuok', username: 'openquok' }
	];

	const articleStatusOptions: { value: DevtoArticleStatus; label: string }[] = [
		{ value: 'draft', label: 'Save as draft on Dev.to' },
		{ value: 'published', label: 'Publish immediately' }
	];

	const aiDisclosureOptions: { value: DevtoAiDisclosureLevel; label: string }[] = [
		{ value: 'not_disclosed', label: 'Not disclosed' },
		{ value: 'no_ai', label: 'No AI' },
		{ value: 'some_ai', label: 'Some AI' },
		{ value: 'fully_autonomous', label: 'Fully autonomous' }
	];

	type Props = {
		title?: string;
		canonical?: string;
		organization?: number | undefined;
		series?: string;
		tags?: DevtoTagOption[];
		articleStatus?: DevtoArticleStatus;
		aiDisclosureLevel?: DevtoAiDisclosureLevel;
		mainImage?: { path: string } | undefined;
		organizationId?: string | null;
		integrationId?: string;
		uploadUid?: string;
		disabled?: boolean;
		deferredCoverPreviewUrl?: string | null;
		onStageDeferredCover?: (file: File) => void;
		onClearDeferredCover?: () => void;
	};

	let {
		title = $bindable(''),
		canonical = $bindable(''),
		organization = $bindable<number | undefined>(undefined),
		series = $bindable(''),
		tags = $bindable<DevtoTagOption[]>([]),
		articleStatus = $bindable<DevtoArticleStatus>('published'),
		aiDisclosureLevel = $bindable<DevtoAiDisclosureLevel>('not_disclosed'),
		mainImage = $bindable<{ path: string } | undefined>(undefined),
		organizationId = null,
		integrationId = '',
		uploadUid = '',
		disabled = false,
		deferredCoverPreviewUrl = null,
		onStageDeferredCover = undefined,
		onClearDeferredCover = undefined
	}: Props = $props();

	function normalizeCanonicalOnBlur() {
		const trimmed = canonical.trim();
		if (!trimmed) return;
		const normalized = normalizeHttpUrlInputIfLikely(trimmed);
		if (normalized !== canonical) canonical = normalized;
	}

	let mediaLibraryOpen = $state(false);
	let dropzoneFiles = $state<FileList | null>(null);

	const hasDeferredCover = $derived(Boolean(deferredCoverPreviewUrl?.trim()));
	const hasCommittedCover = $derived(Boolean(mainImage?.path?.trim()));
	let tagSuggestions = $state<DevtoTagOption[]>([]);
	let organizations = $state<DevtoOrganizationOption[]>([]);

	const canLoadTools = $derived(
		!disabled && Boolean(organizationId) && LIVE_INTEGRATION_ID.test(integrationId)
	);

	const displayOrganizations = $derived(
		organizations.length > 0
			? organizations
			: integrationId.startsWith('landing-mock-')
				? LANDING_MOCK_ORGANIZATIONS
				: []
	);

	$effect(() => {
		if (!canLoadTools || !organizationId) return;
		const orgId = organizationId;
		const channelId = integrationId;
		void untrack(() => loadTools(orgId, channelId));
	});

	async function loadTools(orgId: string, channelId: string) {
		const [tagsResult, orgsResult] = await Promise.all([
			integrationsRepository.triggerIntegrationTool({
				organizationId: orgId,
				integrationId: channelId,
				methodName: 'tags'
			}),
			integrationsRepository.triggerIntegrationTool({
				organizationId: orgId,
				integrationId: channelId,
				methodName: 'organizations'
			})
		]);
		if (tagsResult.ok) {
			tagSuggestions = parseTagOptions(tagsResult.output);
		}
		if (orgsResult.ok) {
			organizations = parseOrganizations(orgsResult.output);
		}
	}

	function parseTagOptions(output: unknown): DevtoTagOption[] {
		if (!Array.isArray(output)) return [];
		const out: DevtoTagOption[] = [];
		const seen: Record<string, true> = {};
		for (const item of output) {
			if (!item || typeof item !== 'object') continue;
			const rec = item as { value?: unknown; label?: unknown };
			const label =
				typeof rec.label === 'string'
					? rec.label.trim()
					: typeof rec.value === 'string'
						? rec.value.trim()
						: '';
			if (!label) continue;
			const key = label.toLowerCase();
			if (seen[key]) continue;
			seen[key] = true;
			const value = typeof rec.value === 'string' && rec.value.trim() ? rec.value.trim() : label;
			out.push({ value, label });
		}
		return out;
	}

	function parseOrganizations(output: unknown): DevtoOrganizationOption[] {
		if (!Array.isArray(output)) return [];
		const out: DevtoOrganizationOption[] = [];
		const seen: Record<number, true> = {};
		for (const item of output) {
			if (!item || typeof item !== 'object') continue;
			const rec = item as { id?: unknown; name?: unknown; username?: unknown };
			const id = typeof rec.id === 'number' ? rec.id : Number(rec.id);
			if (!Number.isFinite(id) || id <= 0 || seen[id]) continue;
			seen[id] = true;
			out.push({
				id,
				name: typeof rec.name === 'string' ? rec.name : String(id),
				username: typeof rec.username === 'string' ? rec.username : ''
			});
		}
		return out;
	}

	function validateCoverFile(file: File): string | null {
		if (!file.type.toLowerCase().startsWith('image/')) {
			return 'Cover image must be an image file.';
		}
		if (file.size > DEVTO_COVER_MAX_BYTES) {
			return 'Cover image must be 2 MB or smaller.';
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
		mainImage = undefined;
		onStageDeferredCover(file);
		toast.success('Cover image ready — save draft or schedule to upload.');
		dropzoneFiles = null;
	}

	function removeCover() {
		mainImage = undefined;
		onClearDeferredCover?.();
	}

	function onOrganizationChange(event: Event) {
		const raw = (event.currentTarget as HTMLSelectElement).value;
		organization = raw ? Number.parseInt(raw, 10) : undefined;
	}
</script>

<div class="space-y-4">
	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="devto-title">Title</label>
		<input
			id="devto-title"
			type="text"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			placeholder="Article title (at least 2 characters)"
			bind:value={title}
			{disabled}
		/>
	</div>

	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="devto-article-status"
			>Article status</label
		>
		<select
			id="devto-article-status"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			bind:value={articleStatus}
			{disabled}
		>
			{#each articleStatusOptions as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
	</div>

	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="devto-ai-disclosure"
			>AI disclosure</label
		>
		<select
			id="devto-ai-disclosure"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			bind:value={aiDisclosureLevel}
			{disabled}
		>
			{#each aiDisclosureOptions as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
		<p class="text-xs text-base-content/50">
			Matches Dev.to’s editor AI label. Sent on publish when not “Not disclosed”.
		</p>
	</div>

	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="devto-canonical"
			>Canonical URL (optional)</label
		>
		<ProviderHttpUrlInput
			id="devto-canonical"
			placeholder="https://example.com/original-post"
			bind:value={canonical}
			onblur={normalizeCanonicalOnBlur}
			{disabled}
		/>
		<p class="text-xs text-base-content/50">
			If this article already lives, paste that URL. Dev.to treat it as the
			original and point readers there. Leave blank for a first-party Dev.to post.
		</p>
	</div>

	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="devto-org">Organization</label>
		<select
			id="devto-org"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			value={organization ?? ''}
			onchange={onOrganizationChange}
			{disabled}
		>
			<option value="">Personal profile</option>
			{#each displayOrganizations as org (org.id)}
				<option value={org.id}>{org.name}{org.username ? ` (@${org.username})` : ''}</option>
			{/each}
		</select>
	</div>

	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="devto-series"
			>Series (optional)</label
		>
		<input
			id="devto-series"
			type="text"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			placeholder="e.g. Shipping notes"
			bind:value={series}
			{disabled}
		/>
		<p class="text-xs text-base-content/50">
			Free-text series name. Dev.to creates the series if not exist.
		</p>
	</div>

	<DevtoTags bind:value={tags} suggestions={tagSuggestions} {disabled} />

	<div class="space-y-2">
		<div class="text-xs font-medium text-base-content/70">Cover image (optional, 1000×420)</div>
		{#if hasDeferredCover || hasCommittedCover}
			{#if deferredCoverPreviewUrl?.trim()}
				<div class="overflow-hidden rounded-lg border border-base-300 bg-base-200/40">
					<img
						src={deferredCoverPreviewUrl}
						alt="Cover preview"
						class="max-h-40 w-full object-cover"
					/>
				</div>
				<p class="text-xs text-base-content/55">{DEFERRED_PROVIDER_COVER_HINT}</p>
			{:else if mainImage?.path}
				<p class="text-xs text-base-content/60 break-all">{mainImage.path}</p>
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
				accept="image/*"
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
				<div class="text-base-content/80 pointer-events-none flex flex-col items-center gap-2 px-4 text-center">
					<span class="relative inline-flex size-10 items-center justify-center text-primary">
						<AbstractIcon name={icons.Images.name} class="size-10" width="40" height="40" />
					</span>
					<div class="space-y-1">
						<p class="text-sm font-medium">Drag and drop a cover image here</p>
						<p class="text-base-content/60 text-xs">or click to browse (max 2 MB)</p>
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
</div>

<MediaLibraryModal
	bind:open={mediaLibraryOpen}
	{organizationId}
	{disabled}
	mediaLocked={true}
	maxAttachBytes={DEVTO_COVER_MAX_BYTES}
	onAttach={(items) => {
		const first = items[0];
		if (first?.path) {
			onClearDeferredCover?.();
			mainImage = { path: first.path };
		}
		mediaLibraryOpen = false;
	}}
/>
