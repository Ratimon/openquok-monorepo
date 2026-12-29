<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseNoteViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';
	import {
		compareNotesByNewest,
		launchShowcaseViewerCanRateNote,
		launchShowcaseViewerRateBlockReason,
		sortNotesForRatingPriority
	} from '$lib/launch-showcase/LaunchShowcaseCommunityNotes.logic';
	import { launchShowcaseCommunityPresenter, launchShowcaseRepository } from '$lib/launch-showcase/index';
	import { authenticationRepository } from '$lib/user-auth/index';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { route } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import LaunchShowcaseCommunityNoteCard from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteCard.svelte';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_EMPTY =
		'No community notes on this post yet. Use the Post tab to add one, or pick another launch.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_RATE_HINT =
		'Rate a note from another workspace member to satisfy the submit gate.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_ON_PRODUCT_HINT =
		'More notes and full context are on the product page.';

	const SUBMIT_NOTES_LIST_LIMIT = 12;

	type Props = {
		row: LaunchShowcaseChartRowViewModel;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		/** Bump to refetch notes (e.g. after posting from a sibling composer). */
		reloadNonce?: number;
		emptyMessage?: string;
		showProductPageLink?: boolean;
	};

	let {
		row,
		workspaceId: _workspaceId,
		submitGate,
		onRefreshGate,
		reloadNonce = 0,
		emptyMessage = LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_EMPTY,
		showProductPageLink = true
	}: Props = $props();

	let notesLoading = $state(false);
	let communityNotesLocal = $state<LaunchShowcaseNoteViewModel[]>([]);
	let notesLoadedForGroup = $state<string | null>(null);

	const isOwner = $derived(row.viewerIsOwner === true);
	const viewerUserId = $derived(authenticationRepository.currentUser?.id ?? null);
	const viewerWorkspaceOwnsListing = $derived(
		Boolean(
			_workspaceId && row.listingOrganizationId && _workspaceId === row.listingOrganizationId
		)
	);
	const rateNoteContext = $derived({
		viewerUserId,
		viewerOwnsListing: isOwner,
		viewerWorkspaceOwnsListing
	});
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
	const productPageHref = $derived(route(`${getRootPathPublicProducts()}/${row.listingSlug}`));

	$effect(() => {
		row.postGroupId;
		reloadNonce;
		communityNotesLocal = [...(row.communityNotes ?? [])];
		notesLoadedForGroup = null;
	});

	$effect(() => {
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
</script>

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
	<p class="mt-3 text-sm text-base-content/75">{emptyMessage}</p>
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
{#if showProductPageLink}
	<p class="mt-3 text-xs text-base-content/55">
		{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_RATE_ON_PRODUCT_HINT}
		<InternalLink href={productPageHref} class="text-primary font-medium">
			View product page
		</InternalLink>
	</p>
{/if}