<script lang="ts">
	import type { CreateSocialPostChannelViewModel } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';
	import type { IntegrationEditorMode } from '$lib/integrations/integrationEditorMode';
	import type { HumanizePresenter } from '$lib/ai-humanize/Humanize.presenter.svelte';
	import type { SummarizerPresenter } from '$lib/ai-summarizer/Summarizer.presenter.svelte';
	import type { WriterPresenter } from '$lib/ai-writer/Writer.presenter.svelte';
	import type {
		BackgroundPanelViewModel,
		DesignTemplateProgrammerModel,
		ExportCanvasToMediaFn,
		PolotnoTemplateListPageProgrammerModel,
		StockPhotoViewModel
	} from '$lib/canvas';
	import type { PostCommentMode } from '$lib/ui/components/posts/AddPostButton.svelte';
	import type { GuestComposerLockAction } from '$lib/posts/constants/guestComposerLock';
	import type { PostMediaProgrammerModel } from '$lib/posts';
	import type { MediaLibraryItemViewModel } from '$lib/medias/GetMedia.presenter.svelte';
	import type { ThreadFollowUpReply } from '$lib/posts/createSocialPost.types';
	import type { ComposerTextHistory } from '$lib/posts/utils/composer';
	import { resolvePreviewProviderSettings } from '$lib/posts/utils/composer';
	import { postMediaPreviewUrls } from '$lib/posts/utils/composer/mediaDrop';
	import {
		activeCrossAccountPlugs,
		buildCrossAccountPlugsProviderPatch,
		type CrossAccountPlugState
	} from '$lib/posts/utils/create-post';
	import type { FetchSignaturesForComposerFn } from '$lib/signatures';

	import { integrationsRepository } from '$lib/integrations';
	import { getMediaPresenter, mediaRepository } from '$lib/medias';
	import {
		applyComposerMediaDetailsSave,
		composerMediaItemSupportsSettings,
		composerMediaPlaybackUrl,
		type ComposerMediaDetailsSavePatch,
		mergeLibraryVmIntoPostMedia,
		resolveComposerMediaLibraryItemVm
	} from '$lib/posts/utils/composer/composerMediaSettings';
	import { datetimeLocalToIso } from '$lib/utils/postingSchedulePreferences';
	import { toast } from '$lib/ui/sonner';
	import * as Dialog from '$lib/ui/dialog';

	import {
		buildCrossAccountPlugPreviewItems,
		crossAccountPlugsFromProviderSettings,
		crossAccountSettingsBucketForIdentifier
	} from '$lib/ui/components/preview/crossAccountPlugPreview';

	import MediaSettings from '$lib/ui/components/media/MediaSettings.svelte';
	import AddPostButton from '$lib/ui/components/posts/AddPostButton.svelte';
	import ComposerGuestLockBadge from '$lib/ui/components/posts/ComposerGuestLockBadge.svelte';
	import CrossAccountPlugs from '$lib/ui/components/posts/plugs/CrossAccountPlugs.svelte';
	import EditorPost from '$lib/ui/components/posts/EditorPost.svelte';
	import PicksSocialsComponent from '$lib/ui/components/posts/PicksSocialsComponent.svelte';
	import SelectGroupTargeting from '$lib/ui/components/posts/SelectGroupTargeting.svelte';
	import SelectTargets from '$lib/ui/components/posts/SelectTargets.svelte';
	import SettingsAccordion from '$lib/ui/components/posts/SettingsAccordion.svelte';
	import ShowAllProviders from '$lib/ui/components/posts/providers/ShowAllProviders.svelte';
	import type { XHtmlBodyPreviewMode } from '$lib/ui/components/posts/providers/x/XPreview.svelte';
	import {
		isXArticleLaunchSettings,
		readXLaunchSettings
	} from '$lib/ui/components/posts/providers/x/xLaunchSettings';
	import SignInToComposerActionModal from '$lib/ui/components/posts/SignInToComposerActionModal.svelte';
	import ThreadRepliesEditor from '$lib/ui/components/posts/thread/ThreadRepliesEditor.svelte';

	type Mode = 'global' | 'custom';

	type Props = {
		stockPhotosVm: readonly StockPhotoViewModel[];
		designTemplatesVm: readonly DesignTemplateProgrammerModel[];
		fetchPolotnoTemplateListPage: (
			params: { query: string; page: number },
			signal?: AbortSignal
		) => Promise<PolotnoTemplateListPageProgrammerModel>;
		backgroundPanelVm: BackgroundPanelViewModel;
		exportCanvasToMedia: ExportCanvasToMediaFn;
		writerPresenter: WriterPresenter;
		summarizerPresenter: SummarizerPresenter;
		humanizePresenter: HumanizePresenter;
		socialChannels: CreateSocialPostChannelViewModel[];
		selectedIds: string[];
		mode: Mode;
		focusedIntegrationId: string | null;
		body?: string;
		busy?: boolean;
		previewText: string;
		charCount: number;
		softCharLimit: number;
		/** When set, pass weighted count to X preview. */
		weightedCharCount?: number;
		/** Unique provider identifiers for AI Writer / Summarizer / Humanize constraint strip. */
		constraintProviderIdentifiers?: readonly string[];
		selectedGroupId: string | null;
		onToggleChannel: (id: string) => void;
		onToggleGlobal: () => void;
		onRemoveSelected: (id: string) => void;
		onFocusIntegration: (id: string) => void;
		onRequestCustomize: (id: string) => void;
		onSelectGroup: (groupId: string | null) => void;
		onToggleSelectAllSchedulable?: () => void;
		allSchedulableChannelsSelected?: boolean;
		editorLocked: boolean;
		editorLockMessage: string;
		onEditorUnlock: () => void;
		editorBannerLeftLabel: string | null;
		editorBannerRightActionLabel: string | null;
		onEditorBannerRightAction: (() => void) | null;
		postComment: PostCommentMode;
		onAddPost: () => void;
		settingsOpen?: boolean;
		providerSettings?: Record<string, unknown>;
		providerSettingsByIntegrationId?: Record<string, Record<string, unknown>>;
		onProviderSettingsChange: (value: Record<string, unknown>) => void;
		onUpdateProviderSettingsForIntegration?: (
			integrationId: string,
			patch: Record<string, unknown>
		) => void;
		threadReplies?: ThreadFollowUpReply[];
		onChangeThreadReplies?: (next: ThreadFollowUpReply[]) => void;
		/** Main post `datetime-local` (ManageModal); used for thread reply delay hints. */
		scheduledPostDatetimeLocal?: string | null;
		threadProviderIdentifier?: string | null;
		/** Integration id for follow-up reply @mentions and toolbar context. */
		threadIntegrationId?: string | null;
		settingsDisabled?: boolean;
		postMediaItems?: PostMediaProgrammerModel[];
		uploadUid?: string;
		organizationId?: string | null;
		loadSignaturesVmForComposer?: FetchSignaturesForComposerFn;
		mediaUrls?: string[];
		maxMediaItems?: number | null;
		scheduleValidationMessage?: string | null;
		/** Provider settings row for the channel used in the preview (same scope as thread replies). */
		previewProviderSettings?: Record<string, unknown>;
		/** Locks per-network customization while authoring a reusable workspace set. */
		contentSetAuthoringNetworkLock?: boolean;
		/**
		 * Public tool composer: local blob attach; library / design / signatures stay behind Sign in + Sign up.
		 */
		guestMode?: boolean;
		/** When guestMode is true, lock dialogs send signed-in visitors to the workspace. */
		isLoggedIn?: boolean;
		composerTextHistory?: ComposerTextHistory;
		composerHistoryKey?: string;
		composerEditorMode?: IntegrationEditorMode;
		composerInlineImagesEnabled?: boolean;
		getDeferredProviderCoverPreviewUrl?: (
			integrationId: string | null | undefined
		) => string | null;
		onStageDeferredProviderCoverForIntegration?: (integrationId: string, file: File) => void;
		onClearDeferredProviderCoverForIntegration?: (integrationId: string) => void;
	};

	let {
		stockPhotosVm,
		designTemplatesVm,
		fetchPolotnoTemplateListPage,
		backgroundPanelVm,
		exportCanvasToMedia,
		writerPresenter,
		summarizerPresenter,
		humanizePresenter,
		socialChannels,
		selectedIds,
		mode,
		focusedIntegrationId,
		body = $bindable(''),
		busy = false,
		previewText,
		charCount,
		softCharLimit,
		weightedCharCount,
		constraintProviderIdentifiers = [],
		selectedGroupId,
		onToggleChannel,
		onToggleGlobal,
		onRemoveSelected,
		onFocusIntegration,
		onRequestCustomize,
		onSelectGroup,
		onToggleSelectAllSchedulable,
		allSchedulableChannelsSelected = false,
		editorLocked,
		editorLockMessage,
		onEditorUnlock,
		editorBannerLeftLabel,
		editorBannerRightActionLabel,
		onEditorBannerRightAction,
		postComment,
		onAddPost,
		settingsOpen = $bindable(false),
		providerSettings = {},
		providerSettingsByIntegrationId = {},
		onProviderSettingsChange,
		onUpdateProviderSettingsForIntegration = undefined,
		threadReplies = [],
		onChangeThreadReplies = undefined,
		scheduledPostDatetimeLocal = null,
		threadProviderIdentifier = null,
		threadIntegrationId = null,
		settingsDisabled = false,
		postMediaItems = $bindable([]),
		uploadUid = '',
		organizationId = null,
		loadSignaturesVmForComposer = undefined,
		mediaUrls = [],
		maxMediaItems = null,
		scheduleValidationMessage = null,
		previewProviderSettings = {},
		contentSetAuthoringNetworkLock = false,
		guestMode = false,
		isLoggedIn = false,
		composerTextHistory = undefined,
		composerHistoryKey = 'global',
		composerEditorMode = 'normal',
		composerInlineImagesEnabled = false,
		getDeferredProviderCoverPreviewUrl = undefined,
		onStageDeferredProviderCoverForIntegration = undefined,
		onClearDeferredProviderCoverForIntegration = undefined
	}: Props = $props();

	let guestLockOpen = $state(false);
	let guestLockAction = $state<GuestComposerLockAction>('connect-channels');

	type ComposerMediaSettingsTarget = {
		readItems: () => PostMediaProgrammerModel[];
		writeItems: (items: PostMediaProgrammerModel[]) => void;
		index: number;
	};

	let composerMediaSettingsOpen = $state(false);
	let composerMediaSettingsVm = $state<MediaLibraryItemViewModel | null>(null);
	let composerMediaSettingsPlaybackUrl = $state<string | null>(null);
	let composerMediaSettingsTarget = $state<ComposerMediaSettingsTarget | null>(null);

	function clearComposerMediaSettingsVm(): void {
		composerMediaSettingsVm = null;
		composerMediaSettingsPlaybackUrl = null;
		composerMediaSettingsTarget = null;
	}

	async function openComposerMediaSettings(target: ComposerMediaSettingsTarget): Promise<void> {
		const orgId = organizationId?.trim();
		if (guestMode || !orgId) return;
		const items = target.readItems();
		const item = items[target.index];
		if (!item || !composerMediaItemSupportsSettings(item)) return;

		try {
			const vm = await resolveComposerMediaLibraryItemVm(orgId, item, getMediaPresenter);
			composerMediaSettingsTarget = target;
			composerMediaSettingsVm = vm;
			composerMediaSettingsPlaybackUrl = composerMediaPlaybackUrl(item);
			composerMediaSettingsOpen = true;
		} catch {
			toast.error('Could not load media details.');
		}
	}

	async function openComposerMediaSettingsForMain(index: number): Promise<void> {
		await openComposerMediaSettings({
			index,
			readItems: () => postMediaItems,
			writeItems: (items) => {
				postMediaItems = items;
			}
		});
	}

	async function openComposerMediaSettingsForReply(
		replyId: string,
		index: number
	): Promise<void> {
		if (!onChangeThreadReplies) return;
		await openComposerMediaSettings({
			index,
			readItems: () => threadReplies.find((r) => r.id === replyId)?.media ?? [],
			writeItems: (items) => {
				onChangeThreadReplies(
					threadReplies.map((r) =>
						r.id === replyId ? { ...r, media: items.length > 0 ? items : [] } : r
					)
				);
			}
		});
	}

	async function onComposerMediaSettingsSaved(patch: ComposerMediaDetailsSavePatch): Promise<void> {
		const orgId = organizationId?.trim();
		const target = composerMediaSettingsTarget;
		if (!orgId || !target) return;

		try {
			const items = [...target.readItems()];
			const current = items[target.index];
			if (!current) return;
			const saved = applyComposerMediaDetailsSave(current, patch);
			const fresh = await resolveComposerMediaLibraryItemVm(orgId, saved, getMediaPresenter);
			items[target.index] = mergeLibraryVmIntoPostMedia(saved, fresh);
			target.writeItems(items);
		} catch {
			toast.error('Could not refresh media details on the post.');
		} finally {
			clearComposerMediaSettingsVm();
		}
	}

	function openGuestLock(action: GuestComposerLockAction) {
		guestLockAction = action;
		guestLockOpen = true;
	}

	const publishDateIso = $derived(
		scheduledPostDatetimeLocal?.trim() ? datetimeLocalToIso(scheduledPostDatetimeLocal) : null
	);

	/** Channel shown in the preview: custom focus, or exactly one selected target in global mode. */
	const previewChannel = $derived.by(() => {
		const integrationId =
			mode === 'custom'
				? focusedIntegrationId
				: selectedIds.length === 1
					? selectedIds[0]
					: null;
		return integrationId ? socialChannels.find((c) => c.id === integrationId) ?? null : null;
	});

	const previewChannelKey = $derived(
		previewChannel?.id ?? `global-${selectedIds.slice().sort().join(',') || 'none'}`
	);

	let xHtmlBodyPreviewMode = $state<XHtmlBodyPreviewMode>('formatted');

	$effect(() => {
		previewChannelKey;
		xHtmlBodyPreviewMode = 'formatted';
	});

	/** Keep preview URLs in sync with strip items (survives per-network channel switches). */
	const effectivePreviewMediaUrls = $derived(
		postMediaItems.length > 0 ? postMediaPreviewUrls(postMediaItems) : mediaUrls
	);

	const effectivePreviewProviderSettings = $derived(
		resolvePreviewProviderSettings(
			previewChannel?.id,
			providerSettingsByIntegrationId,
			previewProviderSettings
		)
	);

	const showXPreviewBodyToggle = $derived.by(() => {
		if ((previewChannel?.identifier ?? '').toLowerCase() !== 'x') return false;
		const xSettings = readXLaunchSettings(effectivePreviewProviderSettings);
		if (isXArticleLaunchSettings(xSettings)) return true;
		return composerEditorMode === 'html' || /<[a-z][\s\S]*>/i.test(previewText);
	});

	const focusedDeferredCoverPreviewUrl = $derived(
		getDeferredProviderCoverPreviewUrl?.(focusedIntegrationId) ?? null
	);

	const previewDeferredProviderCoverUrl = $derived(
		getDeferredProviderCoverPreviewUrl?.(previewChannel?.id ?? null) ?? null
	);

	const previewThreadRepliesVm = $derived(
		threadReplies.filter((r) => typeof r.message === 'string' && r.message.trim().length > 0)
	);

	const previewThreadFinisher = $derived.by(() => {
		const threads = effectivePreviewProviderSettings?.threads;
		if (!threads || typeof threads !== 'object') return null;
		const t = threads as Record<string, unknown>;
		const enabled = typeof t.enabled === 'boolean' ? t.enabled : false;
		if (!enabled) return null;
		const message = typeof t.message === 'string' ? t.message.trim() : '';
		return { enabled: true as const, message: message || "That's a wrap!" };
	});

	/** Threads internal plug (`threads.internalEngagementPlug`) — runs after replies & thread finisher in the worker. */
	let editorPostRef = $state<import('./EditorPost.svelte').default | undefined>();
	let plugSettingsOpen = $state(false);

	/** Public Humanizer header — opens Sound more human on the composer toolbar. */
	export function openHumanize() {
		editorPostRef?.openHumanize?.();
	}

	export function prefillComposerPlainText(text: string): void {
		editorPostRef?.prefillComposerPlainText?.(text);
	}

	function handleToggleGlobalFromTargets() {
		const needsConfirm =
			mode === 'custom' &&
			editorBannerRightActionLabel === 'Back to global' &&
			onEditorBannerRightAction != null;
		if (needsConfirm) {
			editorPostRef?.requestBackToGlobalWithConfirmation?.();
			return;
		}
		onToggleGlobal();
	}

	const previewDelayedEngagementReply = $derived.by(() => {
		const threads = effectivePreviewProviderSettings?.threads;
		if (!threads || typeof threads !== 'object') return null;
		const ig = (threads as Record<string, unknown>).internalEngagementPlug;
		if (!ig || typeof ig !== 'object') return null;
		const p = ig as Record<string, unknown>;
		if (p.enabled !== true) return null;
		const message = typeof p.message === 'string' ? p.message : '';
		const delaySeconds =
			typeof p.delaySeconds === 'number' && Number.isFinite(p.delaySeconds) ? p.delaySeconds : 0;
		return { enabled: true as const, message, delaySeconds };
	});

	const previewScheduleMetaLabel = $derived.by(() => {
		const raw = scheduledPostDatetimeLocal?.trim();
		if (!raw) return null;
		const ms = Date.parse(raw);
		if (Number.isFinite(ms)) {
			return new Date(ms).toLocaleDateString(undefined, {
				year: 'numeric',
				month: '2-digit',
				day: '2-digit'
			});
		}
		const d = new Date(raw);
		if (!Number.isFinite(d.getTime())) return null;
		return d.toLocaleDateString(undefined, {
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		});
	});

	/**
	 * Integration `identifier` used to default the design canvas format.
	 * - Custom: focused channel, or the only selected channel if focus is unset.
	 * - Global: the only selected channel (e.g. “Create post” from IntegrationMenu preselects one id without switching to custom mode).
	 */
	const focusedProviderIdentifier = $derived.by(() => {
		const integrationId =
			mode === 'custom'
				? (focusedIntegrationId ?? (selectedIds.length === 1 ? selectedIds[0] : null))
				: selectedIds.length === 1
					? selectedIds[0]
					: null;
		if (!integrationId) return null;
		return socialChannels.find((c) => c.id === integrationId)?.identifier ?? null;
	});

	const focusedIntegrationIdForComposer = $derived.by(() => {
		if (mode === 'custom') {
			return focusedIntegrationId ?? (selectedIds.length === 1 ? selectedIds[0] : null);
		}
		return selectedIds.length === 1 ? selectedIds[0] : null;
	});

	const plugSettingsIntegrationId = $derived.by(() => {
		if (mode === 'custom') return focusedIntegrationId ?? null;
		return selectedIds.length === 1 ? selectedIds[0] : null;
	});

	const canShowPlugSettings = $derived.by(() => {
		if (!plugSettingsIntegrationId) return false;
		const ch = socialChannels.find((c) => c.id === plugSettingsIntegrationId);
		const id = (ch?.identifier ?? '').toLowerCase();
		return id === 'threads' || id === 'x' || id === 'linkedin' || id === 'linkedin-page';
	});

	type CrossAccountPlugDefinition = {
		identifier: string;
		title: string;
		description: string;
		pickIntegration?: string[];
		fields?: Array<{
			name: string;
			description: string;
			type: string;
			placeholder: string;
		}>;
	};

	function crossAccountSettingsBucket(identifier: string) {
		return crossAccountSettingsBucketForIdentifier(identifier);
	}

	function syncPlugDialogSettingsToParent(force = false): void {
		const integrationId = plugSettingsIntegrationId;
		if (!integrationId || !onUpdateProviderSettingsForIntegration) return;
		const ch = socialChannels.find((c) => c.id === integrationId);
		const bucket = ch ? crossAccountSettingsBucket(ch.identifier ?? '') : null;
		if (!bucket) return;

		const active = activeCrossAccountPlugs(plugDialogCrossAccountPlugs);
		const sig = JSON.stringify(active);
		if (!force && sig === plugDialogLastEmittedSig) return;
		plugDialogLastEmittedSig = sig;
		onUpdateProviderSettingsForIntegration(
			integrationId,
			buildCrossAccountPlugsProviderPatch(bucket, plugDialogCrossAccountPlugs)
		);
	}

	function handlePlugSettingsOpenChange(nextOpen: boolean): void {
		if (!nextOpen) {
			syncPlugDialogSettingsToParent(true);
		}
		plugSettingsOpen = nextOpen;
	}

	function crossAccountDefsProviderKey(identifier: string): string | null {
		const id = (identifier ?? '').toLowerCase();
		if (id === 'threads') return 'threads';
		if (id === 'x') return 'x';
		if (id === 'linkedin' || id === 'linkedin-page') return 'linkedin';
		return null;
	}

	const plugSettingsProviderSettings = $derived.by(() => {
		if (!plugSettingsIntegrationId) return {};
		return providerSettingsByIntegrationId[plugSettingsIntegrationId] ?? {};
	});

	let plugDialogCrossAccountPlugs = $state<CrossAccountPlugState[]>([]);
	let plugDialogDefs = $state<CrossAccountPlugDefinition[]>([]);
	let plugDialogLastLoadedSig = $state('');
	let plugDialogLastEmittedSig = $state('');

	$effect(() => {
		const integrationId = plugSettingsIntegrationId;
		const ch = integrationId ? socialChannels.find((c) => c.id === integrationId) : null;
		const bucket = ch ? crossAccountSettingsBucket(ch.identifier ?? '') : null;
		const settings = plugSettingsProviderSettings;
		if (!integrationId || !bucket) {
			plugDialogCrossAccountPlugs = [];
			plugDialogLastLoadedSig = '';
			return;
		}
		const plugs = crossAccountPlugsFromProviderSettings(settings, bucket);
		const sig = JSON.stringify(plugs);
		if (sig === plugDialogLastLoadedSig) return;
		plugDialogLastLoadedSig = sig;
		plugDialogLastEmittedSig = sig;
		plugDialogCrossAccountPlugs = plugs;
	});

	$effect(() => {
		const orgId = organizationId;
		const integrationId = plugSettingsIntegrationId;
		const open = plugSettingsOpen;
		if (!open || !orgId || !integrationId) {
			plugDialogDefs = [];
			return;
		}
		const ch = socialChannels.find((c) => c.id === integrationId);
		const providerKey = ch ? crossAccountDefsProviderKey(ch.identifier ?? '') : null;
		if (!providerKey) {
			plugDialogDefs = [];
			return;
		}
		void integrationsRepository.getInternalPlugDefinitions(orgId, providerKey).then((defs) => {
			plugDialogDefs = defs.filter((d) => (d.pickIntegration?.length ?? 0) > 0);
		});
	});

	$effect(() => {
		plugDialogCrossAccountPlugs;
		syncPlugDialogSettingsToParent();
	});

	const previewCrossAccountPlugs = $derived.by(() => {
		const ch = previewChannel;
		if (!ch) return [];
		const bucket = crossAccountSettingsBucket(ch.identifier ?? '');
		if (!bucket) return [];
		const plugs = crossAccountPlugsFromProviderSettings(effectivePreviewProviderSettings, bucket);
		const defs =
			ch.id === plugSettingsIntegrationId && plugDialogDefs.length ? plugDialogDefs : [];
		return buildCrossAccountPlugPreviewItems(socialChannels, plugs, defs);
	});
</script>

<div class="grid min-h-0 min-w-0 flex-1 grid-cols-1 divide-y divide-base-300 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
	<div class="flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
		<div class="flex flex-col gap-2">
			{#if !guestMode && onToggleSelectAllSchedulable}
				<div class="flex flex-wrap items-center gap-3">
					<label class="flex cursor-pointer items-center gap-2 text-sm text-base-content/80">
						<input
							type="checkbox"
							class="size-3.5 rounded border-base-300 accent-primary"
							checked={allSchedulableChannelsSelected}
							onchange={() => onToggleSelectAllSchedulable()}
						/>
						Select all
					</label>
					<span class="hidden h-4 w-px bg-base-300 sm:block" aria-hidden="true"></span>
					<div class="relative min-w-0 flex-1 sm:ml-auto sm:flex-none">
						<div class={guestMode ? 'pointer-events-none' : ''} inert={guestMode}>
							<SelectGroupTargeting
								channels={socialChannels}
								selectedGroupId={selectedGroupId}
								onSelect={onSelectGroup}
							/>
						</div>
					</div>
				</div>
			{:else}
				<div class="relative shrink-0 self-end">
					<div class={guestMode ? 'pointer-events-none' : ''} inert={guestMode}>
						<SelectGroupTargeting
							channels={socialChannels}
							selectedGroupId={selectedGroupId}
							onSelect={onSelectGroup}
						/>
					</div>
					{#if guestMode}
						<button
							type="button"
							class="absolute inset-0 z-10 rounded-lg"
							aria-label="Connect your accounts"
							onclick={() => openGuestLock('connect-channels')}
						>
							<ComposerGuestLockBadge />
						</button>
					{/if}
				</div>
			{/if}
			<PicksSocialsComponent
				channels={socialChannels}
				{selectedIds}
				onToggleChannel={onToggleChannel}
				{guestMode}
				{isLoggedIn}
				onConnectAccounts={() => openGuestLock('connect-channels')}
			/>
		</div>

		<SelectTargets
			{mode}
			{focusedIntegrationId}
			{selectedIds}
			channels={socialChannels}
			onToggleGlobal={handleToggleGlobalFromTargets}
			onRemoveSelected={onRemoveSelected}
			onFocusIntegration={onFocusIntegration}
			onRequestCustomize={onRequestCustomize}
		/>

		{#if mode === 'custom' && focusedIntegrationId}
			{@const focused = socialChannels.find((c) => c.id === focusedIntegrationId)}
			{#if focused}
				<div class="mb-3">
					<SettingsAccordion
						bind:open={settingsOpen}
						channel={focused}
						allChannels={socialChannels}
						value={providerSettings}
						onChange={onProviderSettingsChange}
						organizationId={organizationId}
						uploadUid={uploadUid}
						disabled={settingsDisabled}
						deferredCoverPreviewUrl={focusedDeferredCoverPreviewUrl}
						onStageDeferredProviderCover={
							onStageDeferredProviderCoverForIntegration && focusedIntegrationId
								? (file) => onStageDeferredProviderCoverForIntegration(focusedIntegrationId, file)
								: undefined
						}
						onClearDeferredProviderCover={
							onClearDeferredProviderCoverForIntegration && focusedIntegrationId
								? () => onClearDeferredProviderCoverForIntegration(focusedIntegrationId)
								: undefined
						}
					/>
				</div>
			{/if}
		{/if}

		<!-- Wrapper: editor + add-post button -->
		<div class="min-w-0 rounded-lg border border-base-300 bg-base-100/30 p-3">
			<EditorPost
				bind:this={editorPostRef}
				{stockPhotosVm}
				{designTemplatesVm}
				{fetchPolotnoTemplateListPage}
				{backgroundPanelVm}
				{exportCanvasToMedia}
				{writerPresenter}
				{summarizerPresenter}
				{humanizePresenter}
				bind:body
				bind:postMediaItems
				{uploadUid}
				{publishDateIso}
				organizationId={organizationId}
				{loadSignaturesVmForComposer}
				{busy}
				{charCount}
				{softCharLimit}
				composerMode={mode}
				focusedProviderIdentifier={focusedProviderIdentifier}
				constraintProviderIdentifiers={constraintProviderIdentifiers}
				focusedIntegrationId={focusedIntegrationIdForComposer}
				{maxMediaItems}
				{scheduleValidationMessage}
				setsAuthoringNetworkLock={contentSetAuthoringNetworkLock}
				{guestMode}
				{isLoggedIn}
				{composerTextHistory}
				{composerHistoryKey}
				{composerEditorMode}
				{composerInlineImagesEnabled}
				locked={editorLocked}
				lockMessage={editorLockMessage}
				onUnlock={onEditorUnlock}
				bannerLeftLabel={editorBannerLeftLabel}
				bannerRightActionLabel={editorBannerRightActionLabel}
				onBannerRightAction={onEditorBannerRightAction ?? undefined}
				confirmBannerRightAction={editorBannerRightActionLabel === 'Back to global'}
				onOpenComposerMediaSettings={guestMode ? undefined : openComposerMediaSettingsForMain}
			/>

			{#if !onChangeThreadReplies}
				<div class="mt-3">
					<AddPostButton
						onclick={onAddPost}
						postComment={postComment}
						onOpenPlugSettings={canShowPlugSettings ? () => handlePlugSettingsOpenChange(true) : undefined}
						disabled={busy || editorLocked}
					/>
				</div>
			{/if}
		</div>

		{#if onChangeThreadReplies}
			<ThreadRepliesEditor
				providerIdentifier={threadProviderIdentifier}
				{postComment}
				replySoftCharLimit={softCharLimit}
				scheduledPostDatetimeLocal={scheduledPostDatetimeLocal}
				disabled={busy}
				replies={threadReplies}
				onAddReply={onAddPost}
				onOpenPlugSettings={canShowPlugSettings ? () => handlePlugSettingsOpenChange(true) : undefined}
				onChangeReplies={onChangeThreadReplies}
				{uploadUid}
				publishDateIso={publishDateIso}
				{organizationId}
				{loadSignaturesVmForComposer}
				{stockPhotosVm}
				{designTemplatesVm}
				{fetchPolotnoTemplateListPage}
				{backgroundPanelVm}
				{exportCanvasToMedia}
				{writerPresenter}
				{summarizerPresenter}
				{humanizePresenter}
				threadIntegrationId={threadIntegrationId}
				{constraintProviderIdentifiers}
				{guestMode}
				{isLoggedIn}
				onOpenComposerMediaSettings={guestMode ? undefined : openComposerMediaSettingsForReply}
			/>
		{/if}

	</div>
	<div class="min-h-0 min-w-0">
		<div class="bg-base-200/20 flex min-h-[200px] flex-col lg:min-h-0">
			<div class="border-base-300 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
				<div class="text-base-content/90 text-base font-medium">
					Post Preview
				</div>
				{#if showXPreviewBodyToggle}
					<div class="join" role="group" aria-label="Preview body format">
						<button
							type="button"
							class="btn btn-xs join-item {xHtmlBodyPreviewMode === 'formatted' ? 'btn-primary' : 'btn-ghost'}"
							onclick={() => (xHtmlBodyPreviewMode = 'formatted')}
						>
							Normal text
						</button>
						<button
							type="button"
							class="btn btn-xs join-item {xHtmlBodyPreviewMode === 'html' ? 'btn-primary' : 'btn-ghost'}"
							onclick={() => (xHtmlBodyPreviewMode = 'html')}
						>
							HTML
						</button>
					</div>
				{/if}
			</div>
			<div class="flex justify-center p-4 sm:p-6">
				<div class="w-full min-w-0 max-w-full">
				{#key previewChannelKey}
				<ShowAllProviders
					channel={previewChannel}
					{previewText}
					mediaUrls={effectivePreviewMediaUrls}
					mediaStoragePaths={postMediaItems.map((item) => item.path)}
					maximumCharacters={softCharLimit}
					{weightedCharCount}
					threadReplies={previewThreadRepliesVm}
					threadFinisher={previewThreadFinisher}
					delayedEngagementReply={previewDelayedEngagementReply
						? {
								message: previewDelayedEngagementReply.message,
								delaySeconds: previewDelayedEngagementReply.delaySeconds
							}
						: null}
					previewMetaLabel={previewScheduleMetaLabel}
					providerSettings={effectivePreviewProviderSettings}
					crossAccountPlugs={previewCrossAccountPlugs}
					{xHtmlBodyPreviewMode}
					providerDeferredCoverPreviewUrl={previewDeferredProviderCoverUrl}
				/>
				{/key}
				</div>
			</div>
		</div>
	</div>
</div>

<Dialog.Root open={plugSettingsOpen} onOpenChange={handlePlugSettingsOpenChange}>
	<Dialog.Content class="max-h-[min(90vh,760px)] max-w-[calc(100%-2rem)] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title class="text-lg">Plug settings</Dialog.Title>
			<Dialog.Description class="text-base-content/65">
				Configure engagement plugs for the focused channel.
			</Dialog.Description>
		</Dialog.Header>

		{#if plugSettingsIntegrationId}
			{@const focused = socialChannels.find((c) => c.id === plugSettingsIntegrationId)}
			{#if focused && canShowPlugSettings}
				<div class="mt-4">
					<CrossAccountPlugs
						currentChannel={focused}
						allChannels={socialChannels}
						plugs={plugDialogDefs}
						bind:value={plugDialogCrossAccountPlugs}
						disabled={busy}
						compact
					/>
				</div>
			{:else}
				<p class="mt-4 text-sm text-base-content/60">
					No plug settings available for this provider yet.
				</p>
			{/if}
		{/if}

		<div class="mt-6 flex justify-end">
			<Dialog.Close class="border-base-300 bg-base-100 text-base-content rounded-md border px-3 py-2 text-sm hover:bg-base-200">
				Close
			</Dialog.Close>
		</div>
	</Dialog.Content>
</Dialog.Root>

{#if guestMode}
	<SignInToComposerActionModal bind:open={guestLockOpen} action={guestLockAction} {isLoggedIn} />
{:else if organizationId}
	<MediaSettings
		bind:open={composerMediaSettingsOpen}
		mediaVm={composerMediaSettingsVm}
		playbackUrl={composerMediaSettingsPlaybackUrl}
		organizationId={organizationId}
		uploadSimple={async (args) => {
			const orgId = organizationId.trim();
			const pm = await mediaRepository.uploadMediaSimple({
				organizationId: orgId,
				file: args.file,
				filename: args.filename,
				preventSave: args.preventSave
			});
			return getMediaPresenter.toUploadSimpleVm(pm);
		}}
		saveInformation={async (args) => {
			const orgId = organizationId.trim();
			const pm = await mediaRepository.saveMediaInformation({
				organizationId: orgId,
				id: args.id,
				alt: args.alt,
				thumbnail: args.thumbnail,
				thumbnailTimestamp: args.thumbnailTimestamp
			});
			return getMediaPresenter.toSaveMediaInformationVm(pm);
		}}
		onSaved={(patch) => void onComposerMediaSettingsSaved(patch)}
		onClose={clearComposerMediaSettingsVm}
	/>
{/if}
