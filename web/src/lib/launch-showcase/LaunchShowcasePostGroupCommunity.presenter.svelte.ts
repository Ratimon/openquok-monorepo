import type { LaunchShowcaseCommunityPresenter } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseNoteRating,
	LaunchShowcaseNoteViewModel
} from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import {
	launchShowcaseViewerCanRateNote,
	launchShowcaseViewerRateBlockReason,
	splitCommunityNotesHeroAndFeed,
	type LaunchShowcaseCommunityNoteHeroKind
} from '$lib/launch-showcase/LaunchShowcaseCommunityNotes.logic';
import { withAuthRedirectQuery } from '$lib/posts/utils/buildGuestComposerAuthHrefs';
import { getRootPathSignin } from '$lib/user-auth/constants/getRootpathUserAuth';
import { arraysEqual } from '$lib/ui/helpers/common';
import { absoluteUrl, route } from '$lib/utils/path';

function communityContextKey(ctx: LaunchShowcasePostGroupCommunityContext): string {
	return [
		ctx.postGroupId,
		ctx.listingOrganizationId,
		ctx.isLoggedIn,
		ctx.workspaceOrganizationId ?? '',
		ctx.viewerOwnsListing,
		ctx.signInReturnPath,
		ctx.showComposer === false ? '0' : '1',
		ctx.viewerUserId ?? ''
	].join('\0');
}

export type LaunchShowcasePostGroupCommunityHandlers = {
	canRateNote: (note: LaunchShowcaseNoteViewModel) => boolean;
	rateBlockReason: (note: LaunchShowcaseNoteViewModel) => string | null;
	isNoteOwnerForCard: (note: LaunchShowcaseNoteViewModel) => boolean;
	onRate: (note: LaunchShowcaseNoteViewModel, rating: LaunchShowcaseNoteRating) => void;
	onRefreshNotes: () => void;
	onComposerAuthRequired: () => void;
	onComposerSignInPrompt: () => void;
	onSignInDialogOpenChange: (open: boolean) => void;
};

export type LaunchShowcasePostGroupCommunityPanelViewModel = {
	postGroupId: string;
	listingOrganizationId: string;
	isLoggedIn: boolean;
	workspaceOrganizationId: string | null;
	viewerOwnsListing: boolean;
	viewerWorkspaceOwnsListing: boolean;
	showComposer: boolean;
	signInHref: string;
	notesEmpty: boolean;
	hero: LaunchShowcaseNoteViewModel | null;
	heroKind: LaunchShowcaseCommunityNoteHeroKind;
	feed: LaunchShowcaseNoteViewModel[];
	showOwnNoteRatingHint: boolean;
	showSignInDialog: boolean;
	signInDialogTitle: string;
	signInDialogDescription: string;
	canShowComposerLoggedIn: boolean;
	canShowComposerNeedsWorkspace: boolean;
	canShowComposerSignInPrompt: boolean;
	canShowComposerOwnListingMessage: boolean;
};

export type LaunchShowcasePostGroupCommunityContext = {
	postGroupId: string;
	listingOrganizationId: string;
	initialNotes: LaunchShowcaseNoteViewModel[];
	isLoggedIn: boolean;
	workspaceOrganizationId: string | null;
	viewerOwnsListing: boolean;
	signInReturnPath: string;
	showComposer?: boolean;
	viewerUserId: string | null;
};

export class LaunchShowcasePostGroupCommunityPresenter {
	notes = $state<LaunchShowcaseNoteViewModel[]>([]);
	ratingBusyNoteId = $state<string | null>(null);
	showSignInDialog = $state(false);
	signInDialogTitle = $state('Sign in to continue');
	signInDialogDescription = $state('Sign in to use community features on the social chart.');

	private context: LaunchShowcasePostGroupCommunityContext | null = null;
	private contextKey = '';

	readonly handlers: LaunchShowcasePostGroupCommunityHandlers = {
		canRateNote: (note) => this.canRateNote(note),
		rateBlockReason: (note) => this.rateBlockReason(note),
		isNoteOwnerForCard: (note) => this.isNoteOwnerForCard(note),
		onRate: (note, rating) => {
			void this.rateNote(note, rating);
		},
		onRefreshNotes: () => {
			void this.refreshNotes();
		},
		onComposerAuthRequired: () => this.onComposerAuthRequired(),
		onComposerSignInPrompt: () => this.onComposerSignInPrompt(),
		onSignInDialogOpenChange: (open) => this.setShowSignInDialog(open)
	};

	constructor(
		private readonly launchShowcaseRepository: LaunchShowcaseRepository,
		private readonly launchShowcaseCommunityPresenter: LaunchShowcaseCommunityPresenter
	) {}

	/** Returns true when panel state may have changed (notes or routing context). */
	syncContext(next: LaunchShowcasePostGroupCommunityContext): boolean {
		const nextKey = communityContextKey(next);
		const contextChanged = nextKey !== this.contextKey;
		const notesChanged = !arraysEqual(this.notes, next.initialNotes);

		this.context = next;
		this.contextKey = nextKey;
		if (notesChanged) {
			this.notes = [...next.initialNotes];
		}

		return contextChanged || notesChanged;
	}

	private get rateNoteContext() {
		const ctx = this.context;
		if (!ctx) {
			return {
				viewerUserId: null,
				viewerOwnsListing: false,
				viewerWorkspaceOwnsListing: false
			};
		}
		const viewerWorkspaceOwnsListing = Boolean(
			ctx.workspaceOrganizationId &&
				ctx.listingOrganizationId &&
				ctx.workspaceOrganizationId === ctx.listingOrganizationId
		);
		return {
			viewerUserId: ctx.viewerUserId,
			viewerOwnsListing: ctx.viewerOwnsListing,
			viewerWorkspaceOwnsListing
		};
	}

	canRateNote(note: LaunchShowcaseNoteViewModel): boolean {
		if (this.ratingBusyNoteId === note.id) return false;
		return launchShowcaseViewerCanRateNote(note, this.rateNoteContext);
	}

	rateBlockReason(note: LaunchShowcaseNoteViewModel): string | null {
		if (this.canRateNote(note) || note.viewerRating) return null;
		return launchShowcaseViewerRateBlockReason(note, this.rateNoteContext);
	}

	panelVm = $derived.by((): LaunchShowcasePostGroupCommunityPanelViewModel | null => {
		const ctx = this.context;
		if (!ctx) return null;

		const { hero, heroKind, feed } = splitCommunityNotesHeroAndFeed(this.notes);
		const rateCtx = this.rateNoteContext;
		const hasRateableNote =
			ctx.isLoggedIn &&
			this.notes.some((note) => launchShowcaseViewerCanRateNote(note, rateCtx) && !note.viewerRating);
		const showOwnNoteRatingHint =
			ctx.isLoggedIn &&
			!ctx.viewerOwnsListing &&
			!rateCtx.viewerWorkspaceOwnsListing &&
			this.notes.length > 0 &&
			!hasRateableNote &&
			Boolean(ctx.viewerUserId) &&
			this.notes.every((note) => note.authorUserId === ctx.viewerUserId);

		const showComposer = ctx.showComposer !== false;
		const signInHref = absoluteUrl(
			withAuthRedirectQuery(route(getRootPathSignin()), ctx.signInReturnPath)
		);

		return {
			postGroupId: ctx.postGroupId,
			listingOrganizationId: ctx.listingOrganizationId,
			isLoggedIn: ctx.isLoggedIn,
			workspaceOrganizationId: ctx.workspaceOrganizationId,
			viewerOwnsListing: ctx.viewerOwnsListing,
			viewerWorkspaceOwnsListing: rateCtx.viewerWorkspaceOwnsListing,
			showComposer,
			signInHref,
			notesEmpty: this.notes.length === 0,
			hero,
			heroKind,
			feed,
			showOwnNoteRatingHint,
			showSignInDialog: this.showSignInDialog,
			signInDialogTitle: this.signInDialogTitle,
			signInDialogDescription: this.signInDialogDescription,
			canShowComposerLoggedIn:
				showComposer &&
				ctx.isLoggedIn &&
				Boolean(ctx.workspaceOrganizationId) &&
				!ctx.viewerOwnsListing &&
				!rateCtx.viewerWorkspaceOwnsListing,
			canShowComposerNeedsWorkspace: showComposer && ctx.isLoggedIn && !ctx.workspaceOrganizationId,
			canShowComposerSignInPrompt: showComposer && !ctx.isLoggedIn,
			canShowComposerOwnListingMessage:
				showComposer &&
				ctx.isLoggedIn &&
				Boolean(ctx.workspaceOrganizationId) &&
				(ctx.viewerOwnsListing || rateCtx.viewerWorkspaceOwnsListing)
		};
	});

	promptSignIn(title: string, description: string): void {
		this.signInDialogTitle = title;
		this.signInDialogDescription = description;
		this.showSignInDialog = true;
	}

	setShowSignInDialog(open: boolean): void {
		this.showSignInDialog = open;
	}

	isNoteOwnerForCard(note: LaunchShowcaseNoteViewModel): boolean {
		return !this.canRateNote(note) && note.authorUserId === this.context?.viewerUserId;
	}

	async refreshNotes(): Promise<void> {
		const postGroupId = this.context?.postGroupId;
		if (!postGroupId) return;
		this.notes = await this.launchShowcaseRepository.listPostGroupNotes(postGroupId);
	}

	async rateNote(
		note: LaunchShowcaseNoteViewModel,
		rating: LaunchShowcaseNoteRating
	): Promise<void> {
		const ctx = this.context;
		if (!ctx || !this.canRateNote(note)) return;
		if (!ctx.isLoggedIn) {
			this.promptSignIn('Sign in to rate notes', 'Sign in to rate community notes on this post.');
			return;
		}
		if (this.ratingBusyNoteId) return;
		this.ratingBusyNoteId = note.id;
		try {
			const result = await this.launchShowcaseCommunityPresenter.rateTopNote(note.id, rating);
			if (result === 'auth_required') {
				this.promptSignIn('Sign in to rate notes', 'Sign in to rate community notes on this post.');
				return;
			}
			if (result === 'ok') {
				this.notes = this.notes.map((entry) =>
					entry.id === note.id ? { ...entry, viewerRating: rating } : entry
				);
				await this.refreshNotes();
			}
		} finally {
			this.ratingBusyNoteId = null;
		}
	}

	onComposerAuthRequired(): void {
		this.promptSignIn(
			'Sign in to post a note',
			'Sign in with a workspace to post a community note for the submit gate.'
		);
	}

	onComposerSignInPrompt(): void {
		this.promptSignIn(
			'Sign in to post a note',
			'Sign in with a workspace to post a community note.'
		);
	}

	toHandlers(): LaunchShowcasePostGroupCommunityHandlers {
		return this.handlers;
	}
}