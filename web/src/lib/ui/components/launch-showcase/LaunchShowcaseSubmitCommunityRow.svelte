<script lang="ts">
	import { icons } from '$data/icons';
	import { LAUNCH_SHOWCASE_COMMUNITY_NOTE_POSTED_NOTE_NOT_QUALIFYING_TOAST } from '$lib/launch-showcase/utils/submit/submitCommunitySharedMessages';
	import {
		compareNotesByNewest,
		launchShowcaseViewerCanRateNote,
		launchShowcaseViewerRateBlockReason,
		sortNotesForRatingPriority
	} from '$lib/launch-showcase/LaunchShowcaseCommunityNotes.logic';
	import { buildLaunchShowcaseLeadPostPreview } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import {
		launchShowcaseCommunityPresenter,
		launchShowcaseRepository,
		launchShowcaseSubmitPresenter
	} from '$lib/launch-showcase/index';
	import { authenticationRepository } from '$lib/user-auth/index';
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseNoteViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { cn } from '$lib/ui/helpers/common';
	import { route } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import LaunchShowcaseCommunityNoteCard from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteCard.svelte';
	import LaunchShowcaseCommunityNoteComposer from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteComposer.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { toast } from '$lib/ui/sonner';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL =
		'Community note applies to this showcased social post, not the business profile page.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_ROW_TAB_POST = 'Post';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_ROW_TAB_NOTES = 'Notes';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_EMPTY =
		'No community notes on this post yet. Use the Post tab to add one, or pick another launch.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_RATE_HINT =
		'Rate a note from another workspace member to satisfy the submit gate.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_ON_PRODUCT_HINT =
		'More notes and full context are on the product page.';

	type RowPanelTab = 'post' | 'notes';

	type Props = {
		row: LaunchShowcaseChartRowViewModel;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		compact?: boolean;
	};

	let { row, workspaceId, submitGate, onRefreshGate, compact = false }: Props = $props();

	let followBusy = $state(false);
	let followed = $state(false);
	let rowPanelTab = $state<RowPanelTab>('post');
	let panelTabInitialized = $state(false);
	let notesLoading = $state(false);
	let communityNotesLocal = $state<LaunchShowcaseNoteViewModel[]>([]);
	let notesLoadedForGroup = $state<string | null>(null);

	const isOwner = $derived(row.viewerIsOwner === true);
	const viewerUserId = $derived(authenticationRepository.currentUser?.id ?? null);
	const viewerWorkspaceOwnsListing = $derived(
		Boolean(
			workspaceId && row.listingOrganizationId && workspaceId === row.listingOrganizationId
		)
	);
	const rateNoteContext = $derived({
		viewerUserId,
		viewerOwnsListing: isOwner,
		viewerWorkspaceOwnsListing
	});
	const SUBMIT_NOTES_LIST_LIMIT = 12;

	const gateComplete = $derived(Boolean(submitGate?.waived || submitGate?.canQueue));
	const needsGateRating = $derived(
		Boolean(submitGate && !submitGate.waived && !submitGate.ratingSatisfied && !gateComplete)
	);
	const displayNotes = $derived.by(() => {
		const source =
			communityNotesLocal.length > 0 ? communityNotesLocal : [...(row.communityNotes ?? [])];
		if (needsGateRating && !isOwner) {
			const rateable = sortNotesForRatingPriority(
				source.filter(
					(note) => !note.viewerRating && launchShowcaseViewerCanRateNote(note, rateNoteContext)
				)
			);
			const rateableIds = new Set(rateable.map((note) => note.id));
			const rest = [...source]
				.filter((note) => !rateableIds.has(note.id))
				.sort(compareNotesByNewest);
			return [...rateable, ...rest].slice(0, SUBMIT_NOTES_LIST_LIMIT);
		}
		return [...source].sort(compareNotesByNewest).slice(0, SUBMIT_NOTES_LIST_LIMIT);
	});
	const noteCountBadge = $derived(
		Math.max(row.weekCommunityNoteCount, displayNotes.length, communityNotesLocal.length)
	);
	const productPageHref = $derived(route(`${getRootPathPublicProducts()}/${row.listingSlug}`));
	const showNoNotesBadge = $derived(row.weekCommunityNoteCount === 0);
	const leadPostPreview = $derived(
		buildLaunchShowcaseLeadPostPreview({
			leadPost: row.leadPost,
			businessName: row.businessName,
			listingSlug: row.listingSlug
		})
	);

	$effect(() => {
		followed = row.viewerIsFollowing === true;
	});

	$effect(() => {
		row.postGroupId;
		communityNotesLocal = [...(row.communityNotes ?? [])];
		notesLoadedForGroup = null;
		panelTabInitialized = false;
		rowPanelTab = 'post';
	});

	$effect(() => {
		if (panelTabInitialized) return;
		if (needsGateRating && row.weekCommunityNoteCount > 0) {
			rowPanelTab = 'notes';
		}
		panelTabInitialized = true;
	});

	$effect(() => {
		if (rowPanelTab !== 'notes') return;
		const groupId = row.postGroupId;
		if (notesLoadedForGroup === groupId || notesLoading) return;
		void refreshNotes();
	});

	function canRateNote(note: LaunchShowcaseNoteViewModel): boolean {
		return launchShowcaseViewerCanRateNote(note, rateNoteContext);
	}

	function rateBlockedReason(note: LaunchShowcaseNoteViewModel): string | null {
		return launchShowcaseViewerRateBlockReason(note, rateNoteContext);
	}

	function rateCardSpotlight(note: LaunchShowcaseNoteViewModel): 'top' | 'default' {
		return row.topNote?.id === note.id ? 'top' : 'default';
	}

	function setRowPanelTab(tab: RowPanelTab): void {
		if (rowPanelTab === tab) return;
		rowPanelTab = tab;
	}

	async function refreshNotes(): Promise<void> {
		const groupId = row.postGroupId;
		notesLoading = true;
		try {
			communityNotesLocal = await launchShowcaseRepository.listPostGroupNotes(groupId);
			notesLoadedForGroup = groupId;
		} finally {
			notesLoading = false;
		}
	}

	async function onNotePosted(): Promise<void> {
		await refreshNotes();
		await onRefreshGate();
		const gate = launchShowcaseSubmitPresenter.submitGate;
		if (gate?.waived || gate?.canQueue) return;
		if (gate && !gate.noteSatisfied) {
			toast.message(LAUNCH_SHOWCASE_COMMUNITY_NOTE_POSTED_NOTE_NOT_QUALIFYING_TOAST);
		}
	}

	async function onRateNote(
		note: LaunchShowcaseNoteViewModel,
		rating: 'helpful' | 'somewhat_helpful' | 'not_helpful'
	) {
		const result = await launchShowcaseCommunityPresenter.rateTopNote(note.id, rating);
		if (result === 'ok') {
			await refreshNotes();
			await onRefreshGate();
		}
	}

	async function onFollowToggle() {
		if (isOwner || followBusy) return;
		followBusy = true;
		try {
			const result = followed
				? await launchShowcaseCommunityPresenter.unfollowListing(row.entryId)
				: await launchShowcaseCommunityPresenter.followListing(row.entryId);
			if (result === 'ok') {
				followed = !followed;
				await onRefreshGate();
			}
		} finally {
			followBusy = false;
		}
	}
</script>

<div class={compact ? 'space-y-3 pt-1' : 'rounded-xl border border-base-300/80 bg-base-200/25 p-4'}>
	{#if !compact}
		<div class="flex flex-wrap items-start justify-between gap-2">
			<div class="min-w-0">
				<div class="flex flex-wrap items-center gap-2">
					<p class="text-sm font-semibold text-base-content">{row.businessName}</p>
					{#if showNoNotesBadge}
						<span class="badge badge-warning badge-sm">No notes this week</span>
					{/if}
				</div>
				<p class="mt-1 text-sm font-medium leading-snug text-base-content">
					{leadPostPreview.titleText}
				</p>
				{#if leadPostPreview.captionText}
					<p class="line-clamp-3 text-base leading-relaxed text-base-content/85 sm:text-lg">
						{leadPostPreview.captionText}
					</p>
				{/if}
				{#if leadPostPreview.platformLabel}
					<p class="mt-1 text-xs text-base-content/55">{leadPostPreview.platformLabel}</p>
				{/if}
				<p class="mt-1 text-xs text-base-content/55">
					{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL}
				</p>
			</div>
			<InternalLink href={productPageHref} class="text-primary shrink-0 text-xs font-medium">
				View product page
			</InternalLink>
		</div>
	{:else}
		<InternalLink href={productPageHref} class="text-primary text-xs font-medium">
			View product page
		</InternalLink>
	{/if}

	<div class="flex flex-wrap gap-2 {compact ? '' : 'mt-4'}">
		<Button
			type="button"
			variant={followed ? 'outline' : 'ghost'}
			size="sm"
			class="gap-2"
			disabled={followBusy || isOwner}
			onclick={() => void onFollowToggle()}
		>
			<AbstractIcon name={icons.UserPlus.name} width="14" height="14" aria-hidden="true" />
			{followed ? 'Following · Unfollow' : 'Follow business'}
		</Button>
	</div>

	<div
		class="mt-3 flex gap-1 border-b border-base-300/60"
		role="tablist"
		aria-label="Post and community notes"
	>
		<button
			type="button"
			role="tab"
			class={cn(
				'btn btn-ghost btn-sm rounded-b-none border-b-2',
				rowPanelTab === 'post'
					? 'border-primary text-base-content'
					: 'border-transparent text-base-content/60'
			)}
			aria-selected={rowPanelTab === 'post'}
			onclick={() => setRowPanelTab('post')}
		>
			{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_ROW_TAB_POST}
		</button>
		<button
			type="button"
			role="tab"
			class={cn(
				'btn btn-ghost btn-sm gap-1.5 rounded-b-none border-b-2',
				rowPanelTab === 'notes'
					? 'border-primary text-base-content'
					: 'border-transparent text-base-content/60'
			)}
			aria-selected={rowPanelTab === 'notes'}
			onclick={() => setRowPanelTab('notes')}
		>
			{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_ROW_TAB_NOTES}
			{#if noteCountBadge > 0}
				<span class="badge badge-sm badge-ghost tabular-nums">{noteCountBadge}</span>
			{/if}
		</button>
	</div>

	{#if rowPanelTab === 'post'}
		<div class="pt-3" role="tabpanel">
			{#if !compact}
				<div class="mb-3 space-y-1">
					<p class="text-sm font-medium text-base-content">{leadPostPreview.titleText}</p>
					{#if leadPostPreview.captionText}
						<p class="text-base leading-relaxed text-base-content/90 sm:text-lg">
							{leadPostPreview.captionText}
						</p>
					{/if}
					{#if leadPostPreview.platformLabel}
						<p class="text-xs text-base-content/55">{leadPostPreview.platformLabel}</p>
					{/if}
				</div>
			{/if}
			<LaunchShowcaseCommunityNoteComposer
				postGroupId={row.postGroupId}
				workspaceId={workspaceId}
				disabled={submitGate?.waived === true}
				{compact}
				onPosted={onNotePosted}
			/>
		</div>
	{:else}
		<div class="pt-3" role="tabpanel">
			{#if needsGateRating && !isOwner}
				<p class="text-xs text-base-content/70">{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_RATE_HINT}</p>
			{/if}
			{#if notesLoading && displayNotes.length === 0}
				<p class="mt-3 flex items-center gap-2 text-sm text-base-content/70">
					<AbstractIcon
						name={icons.LoaderCircle.name}
						class="size-4 animate-spin"
						width="16"
						height="16"
						aria-hidden="true"
					/>
					Loading notes…
				</p>
			{:else if displayNotes.length === 0}
				<p class="mt-3 text-sm text-base-content/75">{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_EMPTY}</p>
			{:else}
				<ul class="mt-3 flex flex-col gap-2">
					{#each displayNotes as note (note.id)}
						<li>
							<LaunchShowcaseCommunityNoteCard
								{note}
								spotlightKind={rateCardSpotlight(note)}
								showRatingActions={canRateNote(note)}
								isOwner={note.authorUserId === viewerUserId}
								rateBlockedReason={canRateNote(note) ? null : rateBlockedReason(note)}
								onRate={(rating) => void onRateNote(note, rating)}
							/>
						</li>
					{/each}
				</ul>
			{/if}
			<p class="mt-3 text-xs text-base-content/55">
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_ON_PRODUCT_HINT}
				<InternalLink href={productPageHref} class="text-primary font-medium">
					View product page
				</InternalLink>
			</p>
		</div>
	{/if}
</div>