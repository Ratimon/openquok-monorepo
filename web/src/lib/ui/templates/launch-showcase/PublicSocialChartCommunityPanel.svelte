<script lang="ts">
	import { icons } from '$data/icons';

	import { launchShowcaseCommunityPresenter, launchShowcaseRepository } from '$lib/launch-showcase/index';
	import type { LaunchShowcaseChartRowViewModel, LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import {
		launchShowcaseViewerCanRateNote,
		launchShowcaseViewerRateBlockReason
	} from '$lib/launch-showcase/LaunchShowcaseCommunityNotes.logic';
	import { authenticationRepository } from '$lib/user-auth/index';
	import { withAuthRedirectQuery } from '$lib/posts/utils/buildGuestComposerAuthHrefs';
	import { getRootPathSignin } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { page } from '$app/state';
	import { absoluteUrl, route } from '$lib/utils/path';

	import SignInRequiredDialog from '$lib/ui/components/auth/SignInRequiredDialog.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import LaunchShowcaseCommunityNoteCard from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteCard.svelte';
	import LaunchShowcaseCommunityNoteComposer from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteComposer.svelte';

	type Props = {
		row: LaunchShowcaseChartRowViewModel;
		isLoggedIn: boolean;
		workspaceOrganizationId: string | null;
	};

	let { row, isLoggedIn, workspaceOrganizationId }: Props = $props();

	const signInHref = $derived(
		absoluteUrl(
			withAuthRedirectQuery(
				route(getRootPathSignin()),
				`${page.url.pathname}${page.url.search}`
			)
		)
	);
	const isOwner = $derived(row.viewerIsOwner === true);
	const viewerUserId = $derived(authenticationRepository.currentUser?.id ?? null);
	const viewerWorkspaceOwnsListing = $derived(
		Boolean(
			workspaceOrganizationId &&
				row.listingOrganizationId &&
				workspaceOrganizationId === row.listingOrganizationId
		)
	);

	const rateNoteContext = $derived({
		viewerUserId,
		viewerOwnsListing: isOwner,
		viewerWorkspaceOwnsListing
	});

	function canRateNote(note: LaunchShowcaseNoteViewModel): boolean {
		if (ratingBusyNoteId === note.id) return false;
		return launchShowcaseViewerCanRateNote(note, rateNoteContext);
	}

	function rateBlockReason(note: LaunchShowcaseNoteViewModel): string | null {
		if (canRateNote(note) || note.viewerRating) return null;
		return launchShowcaseViewerRateBlockReason(note, rateNoteContext);
	}

	const topSpotlightNoteVm = $derived.by((): LaunchShowcaseNoteViewModel | null => {
		const topId = row.topNote?.id;
		if (!topId) return latestSpotlightNote;
		return communityNotes.find((note) => note.id === topId) ?? null;
	});

	let followed = $state(false);
	let communityNotes = $state<LaunchShowcaseNoteViewModel[]>([]);
	let ratingBusyNoteId = $state<string | null>(null);
	let showSignInDialog = $state(false);
	let signInDialogTitle = $state('Sign in to continue');
	let signInDialogDescription = $state('Sign in to use community features on the social chart.');

	$effect(() => {
		followed = row.viewerIsFollowing === true;
	});

	$effect(() => {
		communityNotes = [...(row.communityNotes ?? [])];
	});

	const supplementalNotes = $derived.by(() => {
		const topId = row.topNote?.id;
		if (!topId) {
			return communityNotes.length > 1 ? communityNotes.slice(1, 5) : [];
		}
		return communityNotes.filter((note) => note.id !== topId).slice(0, 4);
	});

	const latestSpotlightNote = $derived(
		row.topNote ? null : (communityNotes[0] ?? null)
	);

	function promptSignIn(title: string, description: string) {
		signInDialogTitle = title;
		signInDialogDescription = description;
		showSignInDialog = true;
	}

	async function refreshNotes() {
		communityNotes = await launchShowcaseRepository.listPostGroupNotes(row.postGroupId);
	}

	async function onFollow() {
		if (isOwner) return;
		if (!isLoggedIn) {
			promptSignIn(
				'Sign in to follow',
				'Follow businesses on the chart to unlock the submit gate and track listings you care about.'
			);
			return;
		}
		if (followed) {
			const result = await launchShowcaseCommunityPresenter.unfollowListing(row.entryId);
			if (result === 'auth_required') {
				promptSignIn('Sign in to manage follows', 'Your session may have expired. Sign in to update follows.');
				return;
			}
			if (result === 'ok') followed = false;
			return;
		}
		const result = await launchShowcaseCommunityPresenter.followListing(row.entryId);
		if (result === 'auth_required') {
			promptSignIn('Sign in to follow', 'Sign in to follow this business on the chart.');
			return;
		}
		if (result === 'ok') followed = true;
	}

	async function onRateNote(
		note: LaunchShowcaseNoteViewModel,
		rating: 'helpful' | 'somewhat_helpful' | 'not_helpful'
	) {
		if (!canRateNote(note)) return;
		if (!isLoggedIn) {
			promptSignIn('Sign in to rate notes', 'Sign in to rate community notes on this showcased post.');
			return;
		}
		if (ratingBusyNoteId) return;
		ratingBusyNoteId = note.id;
		try {
			const result = await launchShowcaseCommunityPresenter.rateTopNote(note.id, rating);
			if (result === 'auth_required') {
				promptSignIn('Sign in to rate notes', 'Sign in to rate community notes on the chart.');
				return;
			}
			if (result === 'ok') {
				communityNotes = communityNotes.map((entry) =>
					entry.id === note.id ? { ...entry, viewerRating: rating } : entry
				);
				await refreshNotes();
			}
		} finally {
			ratingBusyNoteId = null;
		}
	}
</script>

<div class="rounded-xl border border-base-300/70 bg-base-200/40 p-3 text-sm">
	<p class="text-xs font-semibold uppercase tracking-wide text-base-content/55">Community</p>

	{#if row.topNote}
		<div class="mt-3 space-y-2 rounded-lg border border-base-300/50 bg-base-100/80 p-3">
			<p class="text-xs font-semibold uppercase tracking-wide text-primary/80">Top community note</p>
			{#if row.topNote.questionText}
				<p class="text-sm font-medium text-base-content">{row.topNote.questionText}</p>
			{/if}
			<p class="text-sm leading-relaxed text-base-content/85">{row.topNote.excerpt}</p>
			<p class="text-xs text-base-content/55">
				Score {row.topNote.score} · {row.topNote.ratingCount} ratings
			</p>
			{#if topSpotlightNoteVm && canRateNote(topSpotlightNoteVm)}
				<div class="flex flex-wrap gap-1 pt-1">
					<p class="w-full text-xs text-base-content/60">Was this helpful?</p>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onclick={() => void onRateNote(topSpotlightNoteVm, 'helpful')}
					>
						Helpful
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onclick={() => void onRateNote(topSpotlightNoteVm, 'somewhat_helpful')}
					>
						Somewhat
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onclick={() => void onRateNote(topSpotlightNoteVm, 'not_helpful')}
					>
						Not helpful
					</Button>
				</div>
			{/if}
		</div>
	{:else if latestSpotlightNote}
		<div class="mt-3">
			<LaunchShowcaseCommunityNoteCard
				note={latestSpotlightNote}
				spotlightKind="latest"
				showRatingActions={canRateNote(latestSpotlightNote)}
				isOwner={!canRateNote(latestSpotlightNote) &&
					latestSpotlightNote.authorUserId === viewerUserId}
				rateBlockedReason={rateBlockReason(latestSpotlightNote)}
				onRate={(rating) => void onRateNote(latestSpotlightNote, rating)}
			/>
		</div>
	{:else}
		<p class="mt-2 text-xs leading-relaxed text-base-content/60">
			No community notes yet — be the first to explain why this post is gaining views.
		</p>
	{/if}

	{#if supplementalNotes.length > 0}
		<ul class="mt-3 flex flex-col gap-2">
			{#each supplementalNotes as note (note.id)}
				<li>
					<LaunchShowcaseCommunityNoteCard
						{note}
						spotlightKind="default"
						showRatingActions={canRateNote(note)}
						isOwner={!canRateNote(note) && note.authorUserId === viewerUserId}
						rateBlockedReason={rateBlockReason(note)}
						onRate={(rating) => void onRateNote(note, rating)}
					/>
				</li>
			{/each}
		</ul>
	{/if}

	<div class="mt-3 flex flex-wrap items-center gap-2">
		{#if isOwner}
			<span class="badge badge-outline badge-sm">Your listing</span>
			<p class="text-xs text-base-content/55">You already own this showcased post — follows are for other users.</p>
		{:else}
			<Button type="button" variant={followed ? 'outline' : 'ghost'} size="sm" onclick={() => void onFollow()}>
				<AbstractIcon name={icons.UserPlus.name} width="14" height="14" aria-hidden="true" />
				{followed ? 'Following · Unfollow' : 'Follow business'}
			</Button>
		{/if}
	</div>

	<div class="mt-3 border-t border-base-300/60 pt-3">
		{#if isLoggedIn && workspaceOrganizationId && !isOwner}
			<LaunchShowcaseCommunityNoteComposer
				postGroupId={row.postGroupId}
				workspaceId={workspaceOrganizationId}
				compact
				onPosted={() => refreshNotes()}
				onAuthRequired={() =>
					promptSignIn(
						'Sign in to post a note',
						'Sign in with a workspace to post a community note.'
					)}
			/>
		{:else if isLoggedIn && !workspaceOrganizationId}
			<p class="text-xs text-base-content/65">
				Open <InternalLink href={absoluteUrl('/account')}>your account</InternalLink> and select a
				workspace to post a community note.
			</p>
		{:else if !isLoggedIn}
			<p class="text-xs text-base-content/65">
				<button
					type="button"
					class="link link-primary"
					onclick={() =>
						promptSignIn(
							'Sign in to post a note',
							'Sign in with a workspace to post a community note for the submit gate.'
						)}
				>
					Sign in
				</button>
				to post a note for the submit gate.
			</p>
		{:else}
			<p class="text-xs text-base-content/65">Notes on your own listing do not earn community credit.</p>
		{/if}
	</div>
</div>

<SignInRequiredDialog
	bind:open={showSignInDialog}
	{signInHref}
	title={signInDialogTitle}
	description={signInDialogDescription}
/>