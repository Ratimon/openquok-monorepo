<script lang="ts">
	import type {
		LaunchShowcasePostGroupCommunityHandlers,
		LaunchShowcasePostGroupCommunityPanelViewModel
	} from '$lib/launch-showcase/LaunchShowcasePostGroupCommunity.presenter.svelte';

	import { absoluteUrl } from '$lib/utils/path';

	import { cn } from '$lib/ui/helpers/common';
	import SignInRequiredDialog from '$lib/ui/components/auth/SignInRequiredDialog.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import LaunchShowcaseCommunityNoteCard from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteCard.svelte';
	import LaunchShowcaseCommunityNoteComposer from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteComposer.svelte';

	type Props = {
		panelVm: LaunchShowcasePostGroupCommunityPanelViewModel;
		handlers: LaunchShowcasePostGroupCommunityHandlers;
		class?: string;
	};

	let { panelVm, handlers, class: className = '' }: Props = $props();
</script>

<div class={cn('mt-4 rounded-xl border border-base-300/70 bg-base-200/40 p-3 text-sm', className)}>
	<p class="text-xs font-semibold uppercase tracking-wide text-base-content/55">Community notes</p>

	{#if panelVm.notesEmpty}
		<p class="mt-2 text-xs leading-relaxed text-base-content/60">
			No community notes on this post yet — explain what is working to help other founders and earn submit-gate
			credit.
		</p>
	{:else}
		{#if panelVm.hero}
			<div class="mt-3">
				<LaunchShowcaseCommunityNoteCard
					note={panelVm.hero}
					spotlightKind={panelVm.heroKind === 'top' ? 'top' : 'latest'}
					showRatingActions={handlers.canRateNote(panelVm.hero)}
					isOwner={handlers.isNoteOwnerForCard(panelVm.hero)}
					rateBlockedReason={handlers.rateBlockReason(panelVm.hero)}
					onRate={(rating) => handlers.onRate(panelVm.hero!, rating)}
				/>
			</div>
		{/if}
		{#if panelVm.feed.length > 0}
			<p class="mt-4 text-xs font-semibold uppercase tracking-wide text-base-content/50">More notes</p>
			<ul class="mt-2 flex flex-col gap-3">
				{#each panelVm.feed as note (note.id)}
					<li>
						<LaunchShowcaseCommunityNoteCard
							{note}
							spotlightKind="default"
							showRatingActions={handlers.canRateNote(note)}
							isOwner={handlers.isNoteOwnerForCard(note)}
							rateBlockedReason={handlers.rateBlockReason(note)}
							onRate={(rating) => handlers.onRate(note, rating)}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}

	{#if panelVm.showOwnNoteRatingHint}
		<p class="mt-2 text-xs leading-relaxed text-base-content/60">
			You cannot rate your own note. Rate another founder’s note.
		</p>
	{/if}

	{#if panelVm.showComposer}
		<div class="mt-3 border-t border-base-300/60 pt-3">
			{#if panelVm.canShowComposerLoggedIn}
				<LaunchShowcaseCommunityNoteComposer
					postGroupId={panelVm.postGroupId}
					workspaceId={panelVm.workspaceOrganizationId!}
					compact
					onPosted={handlers.onRefreshNotes}
					onAuthRequired={handlers.onComposerAuthRequired}
				/>
			{:else if panelVm.canShowComposerNeedsWorkspace}
				<p class="text-xs text-base-content/65">
					Open <InternalLink href={absoluteUrl('/account')}>your account</InternalLink> and select a workspace
					to post a community note.
				</p>
			{:else if panelVm.canShowComposerSignInPrompt}
				<p class="text-xs text-base-content/65">
					<button
						type="button"
						class="link link-primary"
						onclick={handlers.onComposerSignInPrompt}
					>
						Sign in
					</button>
					to post a note on this post.
				</p>
			{:else if panelVm.canShowComposerOwnListingMessage}
				<p class="text-xs text-base-content/65">Notes on your own listing do not earn community credit.</p>
			{/if}
		</div>
	{/if}
</div>

<SignInRequiredDialog
	bind:open={() => panelVm.showSignInDialog, handlers.onSignInDialogOpenChange}
	signInHref={panelVm.signInHref}
	title={panelVm.signInDialogTitle}
	description={panelVm.signInDialogDescription}
/>