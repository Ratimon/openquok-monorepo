<script lang="ts">
	import { icons } from '$data/icons';
	import {
		LAUNCH_SHOWCASE_COMMUNITY_NOTE_POSTED_NOTE_NOT_QUALIFYING_TOAST,
		LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL,
		LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_ON_PRODUCT_HINT,
		LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_SECTION_TITLE
	} from '$lib/launch-showcase/constants/launchShowcaseSubmitCommunityGateCopy';
	import { sortNotesForRatingPriority } from '$lib/launch-showcase/LaunchShowcaseCommunityNotes.logic';
	import { buildLaunchShowcaseLeadPostPreview } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import {
		launchShowcaseCommunityPresenter,
		launchShowcaseSubmitPresenter
	} from '$lib/launch-showcase/index';
	import { launchShowcaseViewerCanRateNote } from '$lib/launch-showcase/LaunchShowcaseCommunityNotes.logic';
	import { authenticationRepository } from '$lib/user-auth/index';
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseNoteViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { route } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import LaunchShowcaseCommunityNoteCard from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteCard.svelte';
	import LaunchShowcaseCommunityNoteComposer from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteComposer.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { toast } from '$lib/ui/sonner';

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
	const SUBMIT_RATE_NOTE_CARD_LIMIT = 2;

	const gateComplete = $derived(Boolean(submitGate?.waived || submitGate?.canQueue));
	const needsGateRating = $derived(
		Boolean(submitGate && !submitGate.waived && !submitGate.ratingSatisfied && !gateComplete)
	);
	const rateableNotes = $derived(
		isOwner
			? []
			: sortNotesForRatingPriority(
					(row.communityNotes ?? []).filter(
						(note) =>
							!note.viewerRating && launchShowcaseViewerCanRateNote(note, rateNoteContext)
					)
				).slice(0, SUBMIT_RATE_NOTE_CARD_LIMIT)
	);
	const showTopNotePreview = $derived(
		needsGateRating &&
			row.topNote != null &&
			!rateableNotes.some((note) => note.id === row.topNote?.id)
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

	async function onNotePosted(): Promise<void> {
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
			await onRefreshGate();
		}
	}

	function rateCardSpotlight(note: LaunchShowcaseNoteViewModel): 'top' | 'default' {
		return row.topNote?.id === note.id ? 'top' : 'default';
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
					<p class="line-clamp-2 text-sm text-base-content/65">{leadPostPreview.captionText}</p>
				{/if}
				{#if leadPostPreview.platformLabel}
					<p class="mt-1 text-xs text-base-content/55">{leadPostPreview.platformLabel}</p>
				{/if}
				<p class="mt-1 text-xs text-base-content/55">{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL}</p>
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

	{#if showTopNotePreview && row.topNote}
		<div class="border-t border-base-300/60 pt-3 {compact ? 'mt-3' : 'mt-4'}">
			<p class="text-xs font-semibold uppercase tracking-wide text-primary/80">Top community note</p>
			{#if row.topNote.questionText}
				<p class="mt-1 text-sm font-medium text-base-content">{row.topNote.questionText}</p>
			{/if}
			<p class="mt-1 text-sm leading-relaxed text-base-content/85">{row.topNote.excerpt}</p>
			<p class="mt-1 text-xs text-base-content/55">
				Score {row.topNote.score} · {row.topNote.ratingCount} ratings
			</p>
			<p class="mt-2 text-xs text-base-content/55">
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_ON_PRODUCT_HINT}
				<InternalLink href={productPageHref} class="text-primary font-medium">
					View product page
				</InternalLink>
			</p>
		</div>
	{/if}

	{#if rateableNotes.length > 0}
		<div class="border-t border-base-300/60 pt-3 {compact ? 'mt-3' : 'mt-4'}">
			<p class="text-xs font-semibold uppercase tracking-wide text-base-content/55">
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_SECTION_TITLE}
			</p>
			<ul class="mt-2 flex flex-col gap-2">
				{#each rateableNotes as note (note.id)}
					<li>
						<LaunchShowcaseCommunityNoteCard
							{note}
							spotlightKind={rateCardSpotlight(note)}
							showRatingActions
							isOwner={note.authorUserId === viewerUserId}
							onRate={(rating) => void onRateNote(note, rating)}
						/>
					</li>
				{/each}
			</ul>
			<p class="mt-2 text-xs text-base-content/55">
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_ON_PRODUCT_HINT}
				<InternalLink href={productPageHref} class="text-primary font-medium">
					View product page
				</InternalLink>
			</p>
		</div>
	{/if}

	<div class="border-t border-base-300/60 pt-3 {compact ? 'mt-3' : 'mt-4'}">
		<LaunchShowcaseCommunityNoteComposer
			postGroupId={row.postGroupId}
			workspaceId={workspaceId}
			disabled={submitGate?.waived === true}
			{compact}
			onPosted={onNotePosted}
		/>
	</div>
</div>