<script lang="ts">
	import type { CreateSocialPostChannelViewModel } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';
	import type { SetRowViewModel, SetSnapshotViewModel } from '$lib/sets';

	// --- App / routing ---
	import { browser } from '$app/environment';
	import { getContext } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { route, url } from '$lib/utils/path';

	// --- Area presenters ---
	import {
		getRootPathAccount,
		protectedCalendarPagePresenter,
		protectedHomePagePresenter
	} from '$lib/area-protected';
	import { protectedAppBillingPresenter, isSubscriptionSchedulerLocked } from '$lib/billing';
	import SubscriptionSchedulerLockPanel from '$lib/ui/components/billing/SubscriptionSchedulerLockPanel.svelte';
	import { getSetPresenter } from '$lib/sets';
	import { workspaceSettingsPresenter } from '$lib/settings';

	// --- Feedback ---
	import { toast } from '$lib/ui/sonner';

	// --- Icons ---
	import { icons } from '$data/icons';

	// --- UI ---
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import Scheduler from '$lib/ui/components/calendar-scheduler/Scheduler.svelte';
	import IntegrationMenu from '$lib/ui/components/posts/IntegrationMenu.svelte';
	import {
		postsLimitKey,
		SCHEDULING_LOCKED_BUTTON_CLASS,
		type PostsLimitContext
	} from '$lib/ui/components/posts/postsLimitContext';
	import {
		channelCapKey,
		openChannelLimitDialogForMutation,
		type ChannelCapContext
	} from '$lib/ui/components/channels/channelCapContext';
	import { cn } from '$lib/ui/helpers/common';
	import CreateSocialPostModal from '$lib/ui/components/posts/CreateSocialPostModal.svelte';
	import SetPickerDialog from '$lib/ui/components/posts/SetPickerDialog.svelte';
	import ShowPostActionsModal from '$lib/ui/components/posts/ShowPostActionsModal.svelte';
	import AbstractModal from '$lib/ui/modals/AbstractModal.svelte';
	import MoveChannelGroupModal from '$lib/ui/components/posts/MoveChannelGroupModal.svelte';
	import TimeTable from '$lib/ui/components/posts/TimeTable.svelte';
	import StatisticsModal from '$lib/ui/components/platform-analytics/StatisticsModal.svelte';
	import HomeAccountNoticeBanner from '$lib/ui/components/home/HomeAccountNoticeBanner.svelte';
	import AccountAreaPageHeaderSync from '$lib/ui/components/account/AccountAreaPageHeaderSync.svelte';

	// /account
	const rootPathAccount = getRootPathAccount();
	const accountPath = route(rootPathAccount);
	const accountBillingHref = $derived(url(`${accountPath}/billing`));

	const calendarPresenter = protectedCalendarPagePresenter;
	const postsLimitCtx = getContext<PostsLimitContext>(postsLimitKey);
	const channelCapCtx = getContext<ChannelCapContext | undefined>(channelCapKey);
	const isCreatePostLocked = $derived(postsLimitCtx.isCreatePostLocked());
	const isPostsLimitFull = $derived(postsLimitCtx.isPostsLimitFull());
	const createPostLabel = $derived(postsLimitCtx.createPostActionLabel('Create Post'));

	const postsUsedThisMonth = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.posts?.used ?? 0
	);
	const allowedPostsPerMonth = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.posts?.limit ?? null
	);
	const postsLimit = $derived(
		allowedPostsPerMonth != null && allowedPostsPerMonth >= 1 ? allowedPostsPerMonth : null
	);
	const postsUsageLabel = $derived(
		postsLimit != null ? `${postsUsedThisMonth} / ${postsLimit}` : null
	);
	const showPostsPerMonthSection = $derived(postsLimit != null);
	const showPostsUpgradeCta = $derived(
		postsLimitCtx.isPostsLimitFull() && Boolean(accountBillingHref)
	);

	/** Stable ref for composer `bind:` chain (`calendarPresenter.createSocialPostPresenter`). */
	let createSocialPostModalPresenter = $state.raw(calendarPresenter.createSocialPostPresenter);

	// --- Modal / sheet open state ---
	let createSocialPostOpen = $state(false);

	let setPickOpen = $state(false);
	let setPickRowsVm = $state<SetRowViewModel[]>([]);
	let setPickFinish: ((v: SetSnapshotViewModel | null | undefined) => void) | null = null;

	let moveGroupOpen = $state(false);
	let moveGroupFor = $state<CreateSocialPostChannelViewModel | null>(null);

	let timeTableOpen = $state(false);
	let timeTableFor = $state<CreateSocialPostChannelViewModel | null>(null);

	let actionsOpen = $state(false);
	let actionsPostGroup = $state<string | null>(null);
	/** Pre-selected slot when creating from the calendar (touch / compact layout). */
	let actionsCreateAtIso = $state<string | null>(null);
	/** When set, Preview / Statistics target this row id inside the `post_group` (multi-channel). */
	let actionsFocusPostId = $state<string | null>(null);
	/** When set, Post actions header shows this channel only (avatar + per-channel body). */
	let actionsFocusIntegrationId = $state<string | null>(null);
	let actionsBusy = $state(false);
	let actionsDeleteConfirmOpen = $state(false);

	let statisticsOpen = $state(false);
	let statisticsPostId = $state<string | null>(null);
	let statisticsProviderIdentifier = $state<string | null>(null);

	// --- Routes & workspace ---
	const accountRoot = accountPath;
	const schedulerLocked = $derived(
		isSubscriptionSchedulerLocked(protectedAppBillingPresenter.subscriptionSchedulerLocked)
	);
	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const connectedChannelsVm = $derived(protectedHomePagePresenter.connectedChannelsVm);
	const workspaceTagsVm = $derived(createSocialPostModalPresenter.tagsVm);
	const listStatus = $derived(protectedHomePagePresenter.listStatus);
	const channelsLoadPending = $derived(listStatus === 'idle' || listStatus === 'loading');

	const targetedChannelsVm = $derived(calendarPresenter.targetedChannelsVm);
	const calendarRefreshKey = $derived(calendarPresenter.calendarRefreshKey);

	/** Worker publishes update DB without bumping this key; refetch after tab focus (throttled). */
	let lastCalendarVisibilityBumpMs = 0;
	$effect(() => {
		if (!browser) return;
		const presenter = calendarPresenter;
		const onVisibility = () => {
			if (document.visibilityState !== 'visible') return;
			const now = Date.now();
			if (now - lastCalendarVisibilityBumpMs < 45_000) return;
			lastCalendarVisibilityBumpMs = now;
			presenter.bumpCalendarRefresh();
		};
		document.addEventListener('visibilitychange', onVisibility);
		return () => document.removeEventListener('visibilitychange', onVisibility);
	});

	const groupId = $derived(page.url.searchParams.get('groupId'));

	function clearCalendarGroupIdFromUrl() {
		const params = new URLSearchParams(page.url.searchParams);
		if (!params.has('groupId')) return;
		params.delete('groupId');
		const qs = params.toString();
		void goto(`${page.url.pathname}${qs ? `?${qs}` : ''}`, { replaceState: true, keepFocus: true });
	}

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		void createSocialPostModalPresenter.loadWorkspaceTagsIfNeeded(orgId);
	});

	// --- Navigation & composer ---
	function goBackToAccount() {
		void goto(accountRoot);
	}

	async function chooseSetSnapshotForWorkspace(): Promise<SetSnapshotViewModel | null | undefined> {
		const oid = workspaceId;
		if (!oid) return undefined;
		const rowsVm = await getSetPresenter.loadSetsListVm(oid);
		if (!rowsVm.length) return null;
		return new Promise((resolve) => {
			setPickRowsVm = rowsVm;
			setPickFinish = resolve;
			setPickOpen = true;
		});
	}

	function finishSetPick(value: SetSnapshotViewModel | null | undefined) {
		setPickOpen = false;
		setPickFinish?.(value);
		setPickFinish = null;
	}

	function handleSetPickRow(row: SetRowViewModel) {
		const snapshotVm = getSetPresenter.parseSnapshotFromContentStateless(row.content);
		if (!snapshotVm) {
			toast.error('This set could not be loaded.');
			return;
		}
		finishSetPick(snapshotVm);
	}

	async function openCreatePostForCurrentScope() {
		await openCreatePostForCurrentScopeAtIso(null);
	}

	function handleComposerScheduled() {
		calendarPresenter.bumpCalendarRefresh();
		const delta = createSocialPostModalPresenter.consumeLastPostsUsageRowDelta();
		if (delta) {
			postsLimitCtx.adjustPostsUsedThisMonth(delta);
		}
	}

	function handleComposerDraftSaved() {
		calendarPresenter.bumpCalendarRefresh();
		const delta = createSocialPostModalPresenter.consumeLastPostsUsageRowDelta();
		if (delta) {
			postsLimitCtx.adjustPostsUsedThisMonth(delta);
		}
	}

	async function openCreatePostForCurrentScopeAtIso(preselectScheduledAtIso: string | null) {
		postsLimitCtx.tryCreatePost(async () => {
			const resultVm = calendarPresenter.getCreatePostPrepareOpenOptions();
			if (!resultVm.ok) {
				toast.error(resultVm.error);
				return;
			}
			const oid = workspaceId;
			if (!oid) return;
			const picked = await chooseSetSnapshotForWorkspace();
			if (picked === undefined) return;
			createSocialPostModalPresenter.prepareOpen({
				...resultVm.options,
				preselectScheduledAtIso,
				setSnapshot: picked ?? null
			});
			createSocialPostOpen = true;
		});
	}

	function openEditPostGroup(postGroup: string) {
		if (!workspaceId) {
			toast.error('Select a workspace first.');
			return;
		}
		createSocialPostModalPresenter.prepareEdit(postGroup);
		createSocialPostOpen = true;
	}

	function duplicatePostGroup(postGroup: string) {
		if (!workspaceId) {
			toast.error('Select a workspace first.');
			return;
		}
		createSocialPostModalPresenter.prepareDuplicate(postGroup);
		createSocialPostOpen = true;
	}

	async function previewPostGroup(): Promise<void> {
		const pg = actionsPostGroup;
		if (!pg) return;
		actionsBusy = true;
		try {
			const resultVm = await calendarPresenter.schedulerPresenter.debugExportPostGroup(pg);
			if (!resultVm.ok) {
				toast.error(resultVm.error);
				return;
			}
			const focus = actionsFocusPostId?.trim() ?? '';
			const posts = resultVm.data.posts ?? [];
			const id =
				focus && posts.some((p) => p.id === focus)
					? focus
					: posts[0]?.id;
			if (!id) {
				toast.error('Could not preview this post.');
				return;
			}
			window.open(`/p/${id}?share=true`, '_blank');
		} finally {
			actionsBusy = false;
		}
	}

	// --- Post group actions modal ---
	function openActionsForPostGroup(
		postGroup: string | null,
		focusPostId?: string,
		focusIntegrationId?: string,
		createAtIso?: string
	) {
		const pg = postGroup?.trim() || null;
		const slotIso = createAtIso?.trim() || null;
		if (!pg && !slotIso) return;
		actionsPostGroup = pg;
		actionsCreateAtIso = slotIso;
		actionsFocusPostId = focusPostId?.trim() || null;
		actionsFocusIntegrationId = focusIntegrationId?.trim() || null;
		actionsOpen = true;
	}

	function closeActions() {
		actionsOpen = false;
		actionsPostGroup = null;
		actionsCreateAtIso = null;
		actionsFocusPostId = null;
		actionsFocusIntegrationId = null;
		actionsBusy = false;
		actionsDeleteConfirmOpen = false;
	}

	async function copyPostGroupText() {
		const pg = actionsPostGroup;
		if (!pg) return;
		actionsBusy = true;
		try {
			const resultVm = await calendarPresenter.schedulerPresenter.debugExportPostGroup(pg);
			if (!resultVm.ok) {
				toast.warning('Failed to copy debug data.');
				return;
			}
			await navigator.clipboard.writeText(JSON.stringify(resultVm.data, null, 2));
			toast.success('Debug JSON copied to clipboard.');
		} catch {
			toast.warning('Failed to copy debug data.');
		} finally {
			actionsBusy = false;
		}
	}

	function requestDeletePostGroup() {
		if (!actionsPostGroup) return;
		actionsDeleteConfirmOpen = true;
	}

	async function confirmDeletePostGroup() {
		const pg = actionsPostGroup;
		if (!pg) return;
		actionsDeleteConfirmOpen = false;
		actionsBusy = true;
		try {
			const resultVm = await calendarPresenter.schedulerPresenter.deletePostGroup(pg);
			if (resultVm.ok) {
				toast.success('Post deleted.');
				calendarPresenter.bumpCalendarRefresh();
				closeActions();
				return;
			}
			toast.error(resultVm.error);
		} finally {
			actionsBusy = false;
		}
	}

	// --- Channel chips (IntegrationMenu) ---
	function openTimeTableModal(integration: CreateSocialPostChannelViewModel) {
		timeTableFor = integration;
		timeTableOpen = true;
	}

	function openMoveGroupModal(integration: CreateSocialPostChannelViewModel) {
		moveGroupFor = integration;
		moveGroupOpen = true;
	}

	async function handleRemoveChannel(id: string): Promise<boolean> {
		const resultVm = await calendarPresenter.removeChannel(id);
		if (resultVm.ok) {
			setTimeout(() => toast.success('Channel removed.'), 0);
			return true;
		}
		setTimeout(() => toast.error(resultVm.error), 0);
		return false;
	}

	async function handleSetChannelDisabled(id: string, disabled: boolean): Promise<boolean> {
		const resultVm = await calendarPresenter.setChannelDisabled(id, disabled);
		if (resultVm.ok) {
			toast.success(disabled ? 'Channel disabled.' : 'Channel enabled.');
			return true;
		}
		openChannelLimitDialogForMutation(resultVm.limitKind, channelCapCtx);
		toast.error(resultVm.error);
		return false;
	}

	// --- Effects: reset modal payloads; load integrations when workspace is set ---
	$effect(() => {
		if (!moveGroupOpen) {
			moveGroupFor = null;
		}
	});

	$effect(() => {
		if (!timeTableOpen) {
			timeTableFor = null;
		}
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		calendarPresenter.syncWorkspaceHomeLists();
	});
</script>

<AccountAreaPageHeaderSync
	title="Calendar"
	currentPageLabel="Calendar"
	headingId="account-calendar-heading"
	description="View and manage scheduled posts for this workspace."
/>

{#if schedulerLocked}
	<SubscriptionSchedulerLockPanel />
{:else}
<div class="min-w-0 max-w-full overflow-x-hidden rounded-lg border border-base-300 bg-base-100 p-4 shadow-sm space-y-6 sm:p-6">
	<div class="flex flex-wrap items-center justify-end gap-3">
		<div class="flex items-center gap-2">
			<Button
				type="button"
				variant={isCreatePostLocked ? 'outline' : 'secondary'}
				disabled={!workspaceId}
				onclick={openCreatePostForCurrentScope}
				class={cn('shrink-0 gap-1.5', isCreatePostLocked && SCHEDULING_LOCKED_BUTTON_CLASS)}
			>
				<AbstractIcon
					name={isCreatePostLocked ? icons.Lock.name : icons.Plus.name}
					class="size-4"
					width="16"
					height="16"
				/>
				{createPostLabel}
			</Button>
			<Button type="button" variant="outline" onclick={goBackToAccount}>
				<AbstractIcon name={icons.ArrowLeft.name} class="size-4" width="16" height="16" />
				Back to home
			</Button>
		</div>
	</div>

	{#if showPostsPerMonthSection && postsUsageLabel}
		<HomeAccountNoticeBanner
			iconName={isPostsLimitFull ? icons.Sparkles.name : icons.Info.name}
			tone={isPostsLimitFull ? 'upgrade' : 'neutral'}
			dismissible={false}
		>
			<p class="text-base-content/90">
				{#if isPostsLimitFull}
					You have reached your monthly post limit
					<span class="font-medium tabular-nums">({postsUsageLabel})</span>. Upgrade to schedule more
					posts, or wait until your billing month resets.
				{:else}
					You have used
					<span class="font-medium tabular-nums">{postsUsageLabel}</span>
					scheduled posts this billing month.
				{/if}
			</p>
			{#snippet actions()}
				{#if showPostsUpgradeCta}
					<Button href={accountBillingHref} variant="secondary" size="sm" class="gap-1.5">
						<AbstractIcon name={icons.ArrowUp.name} class="size-4" width="16" height="16" />
						Upgrade plan
					</Button>
				{/if}
			{/snippet}
		</HomeAccountNoticeBanner>
	{/if}

	<section class="space-y-3">
		<div class="flex items-center justify-between gap-3">
			<h3 class="text-lg font-semibold text-base-content">
				Targeted channels
			</h3>
		</div>

		{#if !workspaceId}
			<p class="text-sm text-base-content/70">
				Select or create a workspace to load channels.
			</p>
		{:else if channelsLoadPending}
			<p class="flex items-center gap-2 text-sm text-base-content/70">
				<AbstractIcon name={icons.LoaderCircle.name} class="h-4 w-4 animate-spin" width="16" height="16" />
				Loading channels…
			</p>
		{:else if listStatus === 'error'}
			<p class="text-sm text-error">
				Could not load channels. Try again in a moment.
			</p>
		{:else if connectedChannelsVm.length === 0}
			<p class="text-sm text-base-content/70">
				No channels yet. Go back and use Add Channel to connect one.
			</p>
		{:else if targetedChannelsVm.length === 0}
			<p class="text-sm text-base-content/70">
				No channels match the current filter.
			</p>
		{:else}
			<ul class="flex list-none flex-row flex-wrap items-center gap-2 p-0">
				{#each targetedChannelsVm as integration (integration.id)}
					<li class="min-w-0">
						<IntegrationMenu
							variant="chip"
							showProviderBadge={true}
							{integration}
							workspaceId={workspaceId}
							providerIcon={(id: string) => calendarPresenter.providerIcon(id)}
							continueSetupHref={(i: CreateSocialPostChannelViewModel) =>
								calendarPresenter.continueSetupHref(i)}
							onMoveToGroup={openMoveGroupModal}
							onEditTimeSlots={openTimeTableModal}
							onSetDisabled={handleSetChannelDisabled}
							onRemove={handleRemoveChannel}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="min-w-0 max-w-full space-y-3">
		<h3 class="text-lg font-semibold text-base-content">
			Scheduled posts</h3>
		{#if workspaceId && connectedChannelsVm.length > 0}
			<Scheduler
				presenter={calendarPresenter.schedulerPresenter}
				organizationId={workspaceId}
				channels={connectedChannelsVm}
				tagsVm={workspaceTagsVm}
				groupId={groupId}
				onClearUrlGroupFilter={clearCalendarGroupIdFromUrl}
				refreshKey={calendarRefreshKey}
				onTargetedChannelsChange={(chs) => calendarPresenter.setTargetedChannels(chs)}
				onEditPostGroup={openEditPostGroup}
				openActionsForPostGroup={openActionsForPostGroup}
				onCreatePostAtIso={(iso) => openCreatePostForCurrentScopeAtIso(iso)}
				onRefresh={() => calendarPresenter.bumpCalendarRefresh()}
			/>
		{:else}
			<p class="text-sm text-base-content/70">
				Connect at least one channel to view the calendar.</p>
		{/if}
	</section>
</div>
{/if}

<ShowPostActionsModal
	open={actionsOpen}
	postGroup={actionsPostGroup}
	createAtIso={actionsCreateAtIso}
	focusPostId={actionsFocusPostId}
	focusIntegrationId={actionsFocusIntegrationId}
	busy={actionsBusy}
	channels={connectedChannelsVm}
	channelLookupPosts={calendarPresenter.schedulerPresenter.postsForChannelLookup}
	loadPostGroup={(pg) => calendarPresenter.schedulerPresenter.getPostGroup(pg)}
	onClose={closeActions}
	onEdit={openEditPostGroup}
	onDuplicate={duplicatePostGroup}
	onCopy={copyPostGroupText}
	onDelete={requestDeletePostGroup}
	onPreview={() => void previewPostGroup()}
	onCreatePost={(iso) => {
		closeActions();
		void openCreatePostForCurrentScopeAtIso(iso);
	}}
	onStatistics={(postId, providerIdentifier) => {
		statisticsPostId = postId;
		statisticsProviderIdentifier = providerIdentifier ?? null;
		statisticsOpen = true;
	}}
/>

<AbstractModal
	bind:open={actionsDeleteConfirmOpen}
	title="Are you sure?"
	description="Are you sure you want to delete this post?"
	confirmLabel="Yes, delete it!"
	cancelLabel="No, cancel!"
	onConfirm={() => void confirmDeletePostGroup()}
	onCancel={() => (actionsDeleteConfirmOpen = false)}
/>

<StatisticsModal
	bind:open={statisticsOpen}
	postId={statisticsPostId}
	providerIdentifier={statisticsProviderIdentifier}
	organizationId={workspaceId}
	loadPostAnalytics={(p) => calendarPresenter.loadPostStatisticsAnalyticsVm(p)}
	loadMissingCandidates={(p) => calendarPresenter.loadMissingPublishCandidatesForPost(p)}
	updatePostRelease={(p) => calendarPresenter.updatePostReleaseIdForStatistics(p)}
	onClose={() => {
		statisticsPostId = null;
		statisticsProviderIdentifier = null;
	}}
/>

<CreateSocialPostModal
	bind:open={createSocialPostOpen}
	bind:presenter={createSocialPostModalPresenter}
	workspaceId={workspaceId}
	connectedChannels={connectedChannelsVm}
	uploadUid={workspaceId ?? ''}
	onScheduled={handleComposerScheduled}
	onDraftSaved={handleComposerDraftSaved}
/>

<SetPickerDialog
	bind:open={setPickOpen}
	setsVm={setPickRowsVm}
	onPick={handleSetPickRow}
	onContinueWithout={() => finishSetPick(null)}
	onDismiss={() => finishSetPick(undefined)}
/>

<MoveChannelGroupModal bind:open={moveGroupOpen} integration={moveGroupFor} />

<TimeTable bind:open={timeTableOpen} integration={timeTableFor} />
