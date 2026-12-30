<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseSubmitGateViewModel,
	} from '$lib/launch-showcase/launch-showcase.types';
	import type { SubmitCommunityChartSort } from '$lib/launch-showcase/utils/chart/rankSubmitCommunityChartRows';
	import type { SubmitCommunityOwnListingVm } from '$lib/launch-showcase/utils/submit/submitCommunityOwnListingVm';

	import { icons } from '$data/icons';
	import { getRootPathPublicCharts } from '$lib/area-public/constants/getRootPathPublicCharts';
	import { cn } from '$lib/ui/helpers/common';
	import { route } from '$lib/utils/path';
	import { isSubmitWizardLeadPostCaptionUnresolved } from '$lib/launch-showcase/utils/submit/buildSubmitWizardOwnListingLeadPost';
	import {
		submitWizardLeadPostMissingPreviewImageFields,
		submitWizardLeadPostNeedsProxiedPreviewBlob
	} from '$lib/launch-showcase/utils/submit/submitWizardLeadPostPreviewImage';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import LaunchShowcaseCommunityNoteModal from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteModal.svelte';
	import LaunchShowcaseSubmitCommunityGrid from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityGrid.svelte';
	import LaunchShowcaseSubmitCommunityNotesModal from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityNotesModal.svelte';
	import LaunchShowcaseSubmitCommunityPostCard from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityPostCard.svelte';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_TITLE = 'Join the community';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO =
		'Do both tasks below before you submit for review. Repeat them for each new review after your last submission.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_TITLE = 'Your showcased post (this listing)';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_HINT =
		'Use Post note on your card below. If you have not saved a draft yet (step 4), the dialog will guide you there.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_PREVIEW_ONLY_HINT =
		'Use Post note on your card—save a draft in step 4 when prompted—or pick another launch in the grid below.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_PENDING_HINT =
		'Add a post URL in step 1, then connect a channel in step 2—or pick another launch below.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTE_DONE_RATE_CALLOUT =
		'Community note complete. Rate someone else’s note on another launch to finish the gate.';
	const LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_NOTE =
		'Post a note (20+ characters) on your showcase post for this listing or on another published launch';
	const LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_RATING =
		'Rate another member’s note on a different workspace’s launch (Helpful, Somewhat helpful, or Not helpful)';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_ALL_LAUNCHES_LABEL = 'Browse All Launches';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_REFRESH_POST_PREVIEW_LABEL = 'Refresh post preview';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_GRID_EMPTY =
		'No listed products on the chart yet. Browse all launches or check back soon.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_GRID_LOADING = 'Loading chart posts…';

	const OWN_LISTING_PENDING_POST_GROUP_ID = 'wizard-own-listing-pending';

	type Props = {
		workspaceId: string | null;
		loading: boolean;
		chartRows: LaunchShowcaseChartRowViewModel[];
		chartTotal: number;
		onRequestChartLoad: (params: { page: number; itemsPerPage: number }) => void | Promise<void>;
		sort: SubmitCommunityChartSort;
		onSortChange: (sort: SubmitCommunityChartSort) => void;
		onOpenBrowse: () => void;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		ownListing: SubmitCommunityOwnListingVm | null;
		ownListingPostUrl: string;
		ownListingPreviewError: string | null;
		ownListingPreviewRefreshing: boolean;
		ownListingPreviewImageResetKey?: number;
		onRefreshOwnListingPreview: () => void;
		hasResumableListing: boolean;
		onGoToStep4: () => void;
	};

	let {
		workspaceId,
		loading,
		chartRows,
		chartTotal,
		onRequestChartLoad,
		sort,
		onSortChange,
		onOpenBrowse,
		submitGate,
		onRefreshGate,
		ownListing,
		ownListingPostUrl,
		ownListingPreviewError,
		ownListingPreviewRefreshing,
		ownListingPreviewImageResetKey = 0,
		onRefreshOwnListingPreview,
		hasResumableListing,
		onGoToStep4,
	}: Props = $props();

	const ownListingCaptionUnresolved = $derived(
		Boolean(
			ownListing &&
				isSubmitWizardLeadPostCaptionUnresolved(ownListingPostUrl, ownListing.leadPost)
		)
	);
	const ownListingPreviewImageMissing = $derived(
		Boolean(ownListing && submitWizardLeadPostMissingPreviewImageFields(ownListing.leadPost))
	);
	const showOwnListingPreviewRefresh = $derived(
		ownListingCaptionUnresolved ||
			Boolean(ownListingPreviewError) ||
			ownListingPreviewImageMissing ||
			Boolean(
				ownListing && submitWizardLeadPostNeedsProxiedPreviewBlob(ownListing.leadPost)
			)
	);

	const ownListingChartRow = $derived.by((): LaunchShowcaseChartRowViewModel | null => {
		if (!ownListing) return null;
		return {
			postGroupId: ownListing.postGroupId ?? OWN_LISTING_PENDING_POST_GROUP_ID,
			entryId: 'wizard-own-listing',
			listingSlug: ownListing.listingSlug,
			listingOrganizationId: workspaceId ?? '',
			businessName: ownListing.businessName,
			businessLogoUrl: null,
			rank: 0,
			rankDelta: null,
			viewGain: 0,
			commentGain: 0,
			shareGain: 0,
			likeGain: 0,
			gainIsLifetime: false,
			groupPublishedAt: '',
			showShareMetric: false,
			leadPost: ownListing.leadPost,
			topNote: null,
			communityNotes: [],
			viewerIsOwner: true,
			viewerIsFollowing: false,
			weekCommunityNoteCount: 0,
		};
	});

	let noteModalOpen = $state(false);
	let notesModalOpen = $state(false);
	let noteModalPostGroupId = $state<string | null>(null);
	let noteModalBusinessName = $state('');
	let notesModalRow = $state<LaunchShowcaseChartRowViewModel | null>(null);
	let notesReloadNonce = $state(0);

	const gateComplete = $derived(Boolean(submitGate?.waived || submitGate?.canQueue));
	const noteDoneNeedsRating = $derived(
		Boolean(
			submitGate &&
				!submitGate.waived &&
				submitGate.noteSatisfied &&
				!submitGate.ratingSatisfied &&
				!gateComplete
		)
	);
	const chartsHomeHref = $derived(route(getRootPathPublicCharts()));
	const showChartDevEmptyState = $derived(!loading && chartTotal === 0);

	function setSort(next: SubmitCommunityChartSort): void {
		if (next === sort) return;
		onSortChange(next);
	}

	function openPostNoteForRow(row: LaunchShowcaseChartRowViewModel): void {
		noteModalBusinessName = row.businessName;
		noteModalPostGroupId =
			row.postGroupId === OWN_LISTING_PENDING_POST_GROUP_ID ? null : row.postGroupId;
		noteModalOpen = true;
	}

	function openPostNoteForOwnListing(): void {
		if (!ownListing) return;
		noteModalBusinessName = ownListing.businessName;
		noteModalPostGroupId = ownListing.postGroupId;
		noteModalOpen = true;
	}

	function openRateNotesForRow(row: LaunchShowcaseChartRowViewModel): void {
		notesModalRow = row;
		notesModalOpen = true;
	}

	async function onGateRefreshed(): Promise<void> {
		await onRefreshGate();
		notesReloadNonce += 1;
	}
</script>

<section class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
	<h2 class="text-lg font-semibold text-base-content">{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_TITLE}</h2>
	<p class="mt-1 text-sm text-base-content/70">
		{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO}
	</p>

	{#if submitGate}
		<ul class="mt-4 space-y-1 text-sm text-base-content/80">
			<li class="flex items-center gap-2">
				<AbstractIcon
					name={submitGate.noteSatisfied ? icons.CircleCheck.name : icons.CircleAlert.name}
					class={submitGate.noteSatisfied ? 'size-4 text-success' : 'size-4 text-base-content/40'}
					width="16"
					height="16"
					aria-hidden="true"
				/>
				<span class={submitGate.noteSatisfied ? 'line-through opacity-60' : ''}>
					{LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_NOTE}
				</span>
			</li>
			<li class="flex items-center gap-2">
				<AbstractIcon
					name={submitGate.ratingSatisfied ? icons.CircleCheck.name : icons.CircleAlert.name}
					class={submitGate.ratingSatisfied ? 'size-4 text-success' : 'size-4 text-base-content/40'}
					width="16"
					height="16"
					aria-hidden="true"
				/>
				<span class={submitGate.ratingSatisfied ? 'line-through opacity-60' : ''}>
					{LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_RATING}
				</span>
			</li>
		</ul>
		{#if noteDoneNeedsRating}
			<p class="mt-3 rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-sm text-base-content/85">
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTE_DONE_RATE_CALLOUT}
			</p>
		{/if}
	{/if}

	<section class="mt-6 rounded-xl border border-base-300/80 bg-base-200/25 p-4">
		<h3 class="text-sm font-semibold text-base-content">{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_TITLE}</h3>
		{#if ownListing && ownListingChartRow}
			<p class="mt-1 text-xs text-base-content/65">
				{ownListing.postGroupId
					? LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_HINT
					: LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_PREVIEW_ONLY_HINT}
			</p>
			<div class="mt-3">
				<LaunchShowcaseSubmitCommunityPostCard
					row={ownListingChartRow}
					{workspaceId}
					{submitGate}
					variant="own"
					previewImageResetKey={ownListingPreviewImageResetKey}
					onPostNote={openPostNoteForOwnListing}
					onRateNotes={() => openRateNotesForRow(ownListingChartRow)}
				/>
			</div>
			{#if ownListingPreviewError}
				<p class="mt-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-base-content/85">
					{ownListingPreviewError}
				</p>
			{/if}
			{#if showOwnListingPreviewRefresh}
				<div class="mt-3 flex flex-wrap items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						class="gap-2"
						disabled={ownListingPreviewRefreshing || loading}
						onclick={onRefreshOwnListingPreview}
					>
						<AbstractIcon
							name={icons.RefreshCw.name}
							class={cn('size-4', ownListingPreviewRefreshing && 'animate-spin')}
							width="16"
							height="16"
							aria-hidden="true"
						/>
						{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_REFRESH_POST_PREVIEW_LABEL}
					</Button>
				</div>
			{/if}
		{:else if hasResumableListing}
			<p class="mt-2 text-sm text-base-content/70">
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_HINT}
			</p>
		{:else}
			<p class="mt-2 text-sm text-base-content/70">
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_PENDING_HINT}
			</p>
		{/if}
	</section>

	<div class="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<div class="flex gap-1.5" role="group" aria-label="Sort suggestions">
			<button
				type="button"
				class={cn('btn btn-sm', sort === 'top' ? 'btn-primary' : 'btn-ghost')}
				aria-pressed={sort === 'top'}
				onclick={() => setSort('top')}
			>
				Top
			</button>
			<button
				type="button"
				class={cn('btn btn-sm', sort === 'new' ? 'btn-primary' : 'btn-ghost')}
				aria-pressed={sort === 'new'}
				onclick={() => setSort('new')}
			>
				Latest
			</button>
		</div>
		<Button type="button" variant="outline" size="sm" class="gap-2" onclick={onOpenBrowse}>
			<AbstractIcon name={icons.Search.name} width="14" height="14" aria-hidden="true" />
			{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_ALL_LAUNCHES_LABEL}
		</Button>
	</div>

	{#if showChartDevEmptyState}
		<div class="mt-6 rounded-lg border border-dashed border-base-300 bg-base-200/30 px-4 py-6 text-sm text-base-content/75">
			<p class="font-medium text-base-content">No listed products on the chart yet</p>
			<p class="mt-2">
				For local development, run
				<code class="text-xs">pnpm backend:db:bootstrap-local-dev-user</code>
				to seed a demo listing you can leave a note on. Then reload this page.
			</p>
			<p class="mt-2">
				On production, browse the
				<InternalLink href={chartsHomeHref} class="text-primary">chart</InternalLink>
				home first.
			</p>
		</div>
	{:else}
		<div class="mt-6">
			{#key sort}
				<LaunchShowcaseSubmitCommunityGrid
					rows={chartRows}
					totalItems={chartTotal}
					{loading}
					{workspaceId}
					{submitGate}
					onRefreshGate={onGateRefreshed}
					onRequestLoad={onRequestChartLoad}
					onPostNote={openPostNoteForRow}
					onRateNotes={openRateNotesForRow}
					emptyMessage={LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_GRID_EMPTY}
					loadingMessage={LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_GRID_LOADING}
				/>
			{/key}
		</div>
	{/if}

	{#if gateComplete}
		<p class="mt-4 text-sm text-success">You can continue to your business profile and listing details.</p>
	{/if}
</section>

<LaunchShowcaseCommunityNoteModal
	bind:open={noteModalOpen}
	businessName={noteModalBusinessName}
	postGroupId={noteModalPostGroupId}
	{workspaceId}
	{submitGate}
	onRefreshGate={onGateRefreshed}
	{onGoToStep4}
/>

<LaunchShowcaseSubmitCommunityNotesModal
	bind:open={notesModalOpen}
	row={notesModalRow}
	{workspaceId}
	{submitGate}
	onRefreshGate={onGateRefreshed}
	reloadNonce={notesReloadNonce}
/>