import type { LaunchShowcaseCommunityPresenter } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';

import { describe, expect, it, vi, beforeEach } from 'vitest';

import { LaunchShowcasePostGroupCommunityPresenter } from '$lib/launch-showcase/LaunchShowcasePostGroupCommunity.presenter.svelte';

import { GetSuccessfulLaunchShowcaseNoteVmStub } from '$tests/utils/GetSuccessfulLaunchShowcaseNoteVmStub';

describe('LaunchShowcasePostGroupCommunityPresenter', () => {
	let repository: LaunchShowcaseRepository;
	let communityPresenter: LaunchShowcaseCommunityPresenter;
	let presenter: LaunchShowcasePostGroupCommunityPresenter;

	const peerNote = GetSuccessfulLaunchShowcaseNoteVmStub({
		id: 'note-on-second-post',
		authorUserId: 'author-outside'
	});

	beforeEach(() => {
		repository = {
			listPostGroupNotes: vi.fn()
		} as unknown as LaunchShowcaseRepository;
		communityPresenter = {
			rateTopNote: vi.fn()
		} as unknown as LaunchShowcaseCommunityPresenter;
		presenter = new LaunchShowcasePostGroupCommunityPresenter(repository, communityPresenter);
	});

	describe('when a visitor views community notes on a peer chart post', () => {
		it('should allow posting a note and rating someone else’s answer', () => {
			presenter.syncContext({
				postGroupId: 'post-group-fb-follow-up',
				listingOrganizationId: 'org-host',
				initialNotes: [peerNote],
				isLoggedIn: true,
				workspaceOrganizationId: 'org-visitor',
				viewerOwnsListing: false,
				signInReturnPath: '/products/acme',
				showComposer: true,
				viewerUserId: 'visitor-user'
			});

			const panel = presenter.panelVm;
			expect(panel?.postGroupId).toBe('post-group-fb-follow-up');
			expect(panel?.canShowComposerLoggedIn).toBe(true);
			expect(panel?.canShowComposerOwnListingMessage).toBe(false);
			expect(presenter.canRateNote(peerNote)).toBe(true);
		});
	});

	describe('when the listing owner views notes on their own second chart post', () => {
		it('should block the composer and rating on their organization’s posts', () => {
			presenter.syncContext({
				postGroupId: 'post-group-fb-follow-up',
				listingOrganizationId: 'org-owner',
				initialNotes: [peerNote],
				isLoggedIn: true,
				workspaceOrganizationId: 'org-owner',
				viewerOwnsListing: true,
				signInReturnPath: '/products/acme',
				showComposer: true,
				viewerUserId: 'owner-user'
			});

			const panel = presenter.panelVm;
			expect(panel?.canShowComposerOwnListingMessage).toBe(true);
			expect(panel?.canShowComposerLoggedIn).toBe(false);
			expect(presenter.canRateNote(peerNote)).toBe(false);
			expect(presenter.rateBlockReason(peerNote)).toMatch(/own organization/i);
		});
	});

	describe('when the visitor rates a note from the panel', () => {
		it('should delegate to the community presenter and refresh notes on success', async () => {
			const refreshed = [
				GetSuccessfulLaunchShowcaseNoteVmStub({
					id: peerNote.id,
					viewerRating: 'helpful',
					ratingCount: 1,
					score: 1
				})
			];
			vi.mocked(communityPresenter.rateTopNote).mockResolvedValue('ok');
			vi.mocked(repository.listPostGroupNotes).mockResolvedValue(refreshed);

			presenter.syncContext({
				postGroupId: 'post-group-1',
				listingOrganizationId: 'org-host',
				initialNotes: [peerNote],
				isLoggedIn: true,
				workspaceOrganizationId: 'org-visitor',
				viewerOwnsListing: false,
				signInReturnPath: '/products/acme',
				showComposer: true,
				viewerUserId: 'visitor-user'
			});

			await presenter.rateNote(peerNote, 'helpful');

			expect(communityPresenter.rateTopNote).toHaveBeenCalledWith(peerNote.id, 'helpful');
			expect(repository.listPostGroupNotes).toHaveBeenCalledWith('post-group-1');
			expect(presenter.panelVm?.hero?.viewerRating).toBe('helpful');
		});
	});
});