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

	import * as Accordion from '$lib/ui/accordion';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import LaunchShowcaseCommunityNoteComposer from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteComposer.svelte';
	import { buildLaunchShowcaseLeadPostPreview } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { isSubmitWizardLeadPostCaptionUnresolved } from '$lib/launch-showcase/utils/submit/buildSubmitWizardOwnListingLeadPost';

	import LaunchShowcaseSubmitCommunityRow from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityRow.svelte';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_TITLE = 'Join the community';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO =
		'Do both tasks below before you submit for review. Repeat them for each new review after your last submission.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_TITLE = 'Your showcased post (this listing)';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_HINT =
		'Post a community note on this showcase post once your listing draft is saved (step 4).';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_PREVIEW_ONLY_HINT =
		'This is the post from step 1. Save a draft in step 4 to post a note here—or pick another launch below.';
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

	type Props = {
		workspaceId: string | null;
		loading: boolean;
		chartRows: LaunchShowcaseChartRowViewModel[];
		sort: SubmitCommunityChartSort;
		onSortChange: (sort: SubmitCommunityChartSort) => void;
		onOpenBrowse: () => void;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		ownListing: SubmitCommunityOwnListingVm | null;
		ownListingPostUrl: string;
		ownListingPreviewError: string | null;
		ownListingPreviewRefreshing: boolean;
		onRefreshOwnListingPreview: () => void;
		hasResumableListing: boolean;
	};

	let {
		workspaceId,
		loading,
		chartRows,
		sort,
		onSortChange,
		onOpenBrowse,
		submitGate,
		onRefreshGate,
		ownListing,
		ownListingPostUrl,
		ownListingPreviewError,
		ownListingPreviewRefreshing,
		onRefreshOwnListingPreview,
		hasResumableListing
	}: Props = $props();

	const ownListingPreview = $derived(
		ownListing
			? buildLaunchShowcaseLeadPostPreview({
					businessName: ownListing.businessName,
					listingSlug: ownListing.listingSlug,
					leadPost: ownListing.leadPost
				})
			: null
	);

	const ownListingCaptionUnresolved = $derived(
		Boolean(
			ownListing &&
				isSubmitWizardLeadPostCaptionUnresolved(ownListingPostUrl, ownListing.leadPost)
		)
	);

	let openPostGroupId = $state<string | undefined>(undefined);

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

	async function onOwnListingNotePosted(): Promise<void> {
		await onRefreshGate();
	}

	function setSort(next: SubmitCommunityChartSort): void {
		if (next === sort) return;
		onSortChange(next);
	}

	function onAccordionOpenChange(postGroupId: string, nextOpen: boolean): void {
		if (nextOpen) {
			openPostGroupId = postGroupId;
			return;
		}
		if (openPostGroupId === postGroupId) {
			openPostGroupId = undefined;
		}
	}

	$effect(() => {
		if (chartRows.length === 0) {
			openPostGroupId = undefined;
			return;
		}
		if (!openPostGroupId || !chartRows.some((row) => row.postGroupId === openPostGroupId)) {
			openPostGroupId = chartRows[0]?.postGroupId;
		}
	});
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
		{#if ownListing && ownListingPreview}
			<p class="mt-1 text-xs text-base-content/65">
				{ownListing.postGroupId
					? LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_HINT
					: LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_OWN_LISTING_PREVIEW_ONLY_HINT}
			</p>
			<div class="mt-3 rounded-lg border border-base-300/60 bg-base-100/80 p-3">
				<p class="text-sm font-semibold text-base-content">{ownListing.businessName}</p>
				{#if ownListingPreview.titleText !== ownListing.businessName}
					<p class="mt-1 text-sm font-medium leading-snug text-base-content">
						{ownListingPreview.titleText}
					</p>
				{/if}
				{#if ownListingPreview.captionText}
					<p
						class={cn(
							'line-clamp-6 text-sm leading-relaxed text-base-content/85',
							ownListingPreview.titleText !== ownListing.businessName ? 'mt-2' : 'mt-1'
						)}
					>
						{ownListingPreview.captionText}
					</p>
				{/if}
				{#if ownListingPreview.platformLabel}
					<p class="mt-2 text-xs text-base-content/55">{ownListingPreview.platformLabel}</p>
				{/if}
			</div>
			{#if ownListingPreviewError}
				<p class="mt-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-base-content/85">
					{ownListingPreviewError}
				</p>
			{/if}
			{#if ownListingCaptionUnresolved || ownListingPreviewError}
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
			{#if ownListing.postGroupId}
				<div class="mt-3">
					<LaunchShowcaseCommunityNoteComposer
						postGroupId={ownListing.postGroupId}
						{workspaceId}
						disabled={submitGate?.waived === true}
						onPosted={onOwnListingNotePosted}
					/>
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

	{#if loading}
		<p class="mt-6 flex items-center gap-2 text-sm text-base-content/70">
			<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
			Loading chart posts…
		</p>
	{:else if chartRows.length === 0}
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
		<Accordion.Root class="mt-6 space-y-2">
			{#each chartRows as row (row.postGroupId)}
				<Accordion.Item
					class="rounded-xl border border-base-300/80 bg-base-200/25"
					open={openPostGroupId === row.postGroupId}
					onOpenChange={(next) => onAccordionOpenChange(row.postGroupId, next)}
				>
					<Accordion.Trigger class="flex items-center gap-2 px-4 py-3 text-left">
						{@const preview = buildLaunchShowcaseLeadPostPreview({
							leadPost: row.leadPost,
							businessName: row.businessName,
							listingSlug: row.listingSlug
						})}
						<span class="min-w-0 flex-1">
							<span class="block truncate text-sm font-semibold text-base-content">{row.businessName}</span>
							<span class="mt-0.5 block truncate text-sm font-medium text-base-content">
								{preview.titleText}
							</span>
							{#if preview.captionText}
								<span class="mt-0.5 line-clamp-1 block text-xs text-base-content/65">
									{preview.captionText}
								</span>
							{/if}
							{#if preview.platformLabel}
								<span class="mt-0.5 block text-xs text-base-content/55">{preview.platformLabel}</span>
							{/if}
						</span>
						{#if row.weekCommunityNoteCount === 0}
							<span class="badge badge-warning badge-sm shrink-0">No notes this week</span>
						{/if}
						<AbstractIcon
							name={openPostGroupId === row.postGroupId ? icons.Minus.name : icons.Plus.name}
							class="size-4 shrink-0 text-base-content/50"
							width="16"
							height="16"
							aria-hidden="true"
						/>
					</Accordion.Trigger>
					<Accordion.Content class="border-t border-base-300/60 px-4 pb-4">
						<LaunchShowcaseSubmitCommunityRow
							{row}
							{workspaceId}
							{submitGate}
							{onRefreshGate}
							compact
						/>
					</Accordion.Content>
				</Accordion.Item>
			{/each}
		</Accordion.Root>
	{/if}

	{#if gateComplete}
		<p class="mt-4 text-sm text-success">You can continue to your business profile and listing details.</p>
	{/if}
</section>