import type { LaunchShowcaseCommunityPresenter } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';

import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';

import { PublicLaunchProductBySlugPagePresenter } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import { authenticationRepository } from '$lib/user-auth/index';
import { workspaceSettingsPresenter } from '$lib/settings';

import {
	GetLaunchProductPageWithSecondFacebookPostGroupStub,
	GetLaunchProductPageWithVisualPostPreviewsStub,
	GetQueuedLaunchProductPageVmStub,
	GetSuccessfulLaunchProductPageVmStub
} from '$tests/utils/GetSuccessfulLaunchProductPageVmStub';

const APPROVED_CHART_URL = new URL('https://www.openquok.com/products/openquok-chart-demo');

const authState = {
	currentUser: null as { id: string } | null
};

vi.mock('$lib/user-auth/index', () => ({
	authenticationRepository: {
		checkAuth: vi.fn(),
		isAuthenticated: vi.fn(),
		get currentUser() {
			return authState.currentUser;
		}
	}
}));

vi.mock('$lib/settings', () => ({
	workspaceSettingsPresenter: {
		currentWorkspaceId: null as string | null,
		load: vi.fn()
	}
}));

describe('PublicLaunchProductBySlugPagePresenter', () => {
	let launchShowcaseRepository: LaunchShowcaseRepository;
	let launchShowcaseCommunityPresenter: LaunchShowcaseCommunityPresenter;
	let presenter: PublicLaunchProductBySlugPagePresenter;

	beforeAll(() => {
		launchShowcaseRepository = {
			getProductBySlug: vi.fn(),
			getProductReviews: vi.fn(),
			getProductUpdates: vi.fn()
		} as unknown as LaunchShowcaseRepository;

		launchShowcaseCommunityPresenter = {} as LaunchShowcaseCommunityPresenter;

		presenter = new PublicLaunchProductBySlugPagePresenter(
			launchShowcaseRepository,
			launchShowcaseCommunityPresenter
		);
	});

	beforeEach(() => {
		vi.mocked(authenticationRepository.checkAuth).mockReset();
		vi.mocked(authenticationRepository.isAuthenticated).mockReset();
		vi.mocked(launchShowcaseRepository.getProductBySlug).mockReset();
		vi.mocked(launchShowcaseRepository.getProductReviews).mockReset();
		vi.mocked(launchShowcaseRepository.getProductUpdates).mockReset();
		workspaceSettingsPresenter.currentWorkspaceId = null;
		authState.currentUser = null;
		presenter.resetOwnerPreviewClientState();
	});

	describe('when a visitor opens an approved chart product (SSR)', () => {
		it('should return null when the slug does not match any listing', async () => {
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(null);

			const result = await presenter.loadPublicProductDetailStateless({
				listingSlug: 'missing',
				requestUrl: APPROVED_CHART_URL,
				companyInformationPm: { config: { NAME: 'OpenQuok' } },
				marketingInformationPm: null
			});

			expect(result).toBeNull();
		});

		it('should load reviews, updates, indexable meta, and JSON-LD for openquok-chart-demo', async () => {
			const productVm = GetSuccessfulLaunchProductPageVmStub({
				profile: { name: 'Chart Demo Product' }
			});
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(productVm);
			vi.mocked(launchShowcaseRepository.getProductReviews).mockResolvedValue({
				summary: { reviewCount: 0, averageRating: 0 },
				reviews: []
			});
			vi.mocked(launchShowcaseRepository.getProductUpdates).mockResolvedValue({
				summary: { totalCount: 0 },
				updates: []
			});

			const result = await presenter.loadPublicProductDetailStateless({
				listingSlug: 'openquok-chart-demo',
				requestUrl: APPROVED_CHART_URL,
				companyInformationPm: { config: { NAME: 'OpenQuok' } },
				marketingInformationPm: null
			});

			expect(result).not.toBeNull();
			expect(result!.productVm.profile.name).toBe('Chart Demo Product');
			expect(result!.deferOwnerPreviewLoad).toBe(false);
			expect(result!.noindex).toBe(false);
			expect(result!.pageMetaTags.robots).toBe('index,follow');
			expect(result!.pageMetaTags.title).toContain('Chart Demo Product');
			expect(launchShowcaseRepository.getProductReviews).toHaveBeenCalledWith(
				'openquok-chart-demo',
				undefined
			);
			expect(launchShowcaseRepository.getProductUpdates).toHaveBeenCalledWith(
				'openquok-chart-demo',
				expect.objectContaining({ limit: 1, offset: 0 })
			);
			expect(result!.schemaData).toMatchObject({ '@context': 'https://schema.org' });
		});

		it('should attach review summaries when the Reviews tab has published feedback', async () => {
			const productVm = GetSuccessfulLaunchProductPageVmStub();
			const reviewsVm = {
				summary: { reviewCount: 2, averageRating: 4.5 },
				reviews: [
					{
						id: 'review-1',
						rating: 5,
						body: 'Great launch tooling.',
						createdAt: '2026-06-01T00:00:00.000Z',
						author: { fullName: 'Alex', username: 'alex' }
					}
				]
			};
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(productVm);
			vi.mocked(launchShowcaseRepository.getProductReviews).mockResolvedValue(reviewsVm);
			vi.mocked(launchShowcaseRepository.getProductUpdates).mockResolvedValue({
				summary: { totalCount: 0 },
				updates: []
			});

			const result = await presenter.loadPublicProductDetailStateless({
				listingSlug: 'openquok-chart-demo',
				requestUrl: APPROVED_CHART_URL,
				companyInformationPm: { config: { NAME: 'OpenQuok' } },
				marketingInformationPm: null
			});

			expect(result!.productReviewsVm).toEqual(reviewsVm);
			expect(result!.productReviewsVm?.summary.reviewCount).toBe(2);
		});

		it('should not show internal status badges on the public approved page', () => {
			const productVm = GetSuccessfulLaunchProductPageVmStub({
				status: 'approved',
				isOwnerPreview: false,
				isSharePreview: false
			});

			expect(presenter.showInternalBadgesFor(productVm)).toBe(false);
		});
	});

	describe('when a visitor opens a queued or draft listing', () => {
		it('should set noindex and skip reviews and updates fetches', async () => {
			const productVm = GetQueuedLaunchProductPageVmStub({ slug: 'draft-product' });
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(productVm);

			const result = await presenter.loadPublicProductDetailStateless({
				listingSlug: 'draft-product',
				requestUrl: new URL('https://www.openquok.com/products/draft-product'),
				companyInformationPm: null,
				marketingInformationPm: null
			});

			expect(result!.noindex).toBe(true);
			expect(result!.pageMetaTags.robots).toBe('noindex, nofollow');
			expect(launchShowcaseRepository.getProductReviews).not.toHaveBeenCalled();
			expect(launchShowcaseRepository.getProductUpdates).not.toHaveBeenCalled();
		});

		it('should show internal badges while the listing is not approved', () => {
			expect(presenter.showInternalBadgesFor(GetQueuedLaunchProductPageVmStub())).toBe(true);
		});
	});

	describe('when a signed-in owner belongs to the listing workspace', () => {
		it('should treat the viewer as the listing owner', () => {
			const productVm = GetSuccessfulLaunchProductPageVmStub({
				listingOrganizationId: 'org-workspace'
			});
			workspaceSettingsPresenter.currentWorkspaceId = 'org-workspace';
			presenter.setLoggedInContext(true);

			expect(presenter.viewerOwnsListingFor(productVm)).toBe(true);
		});

		it('should not treat a logged-out visitor as the owner', () => {
			const productVm = GetSuccessfulLaunchProductPageVmStub({
				listingOrganizationId: 'org-workspace'
			});
			workspaceSettingsPresenter.currentWorkspaceId = 'org-workspace';
			presenter.setLoggedInContext(false);

			expect(presenter.viewerOwnsListingFor(productVm)).toBe(false);
		});
	});

	describe('when post groups include persisted image and video previews', () => {
		const visualVm = () => GetLaunchProductPageWithVisualPostPreviewsStub();

		it('should pass TikTok and Instagram preview fields through SSR load', async () => {
			const productVm = visualVm();
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(productVm);
			vi.mocked(launchShowcaseRepository.getProductReviews).mockResolvedValue({
				summary: { reviewCount: 0, averageRating: 0 },
				reviews: []
			});
			vi.mocked(launchShowcaseRepository.getProductUpdates).mockResolvedValue({
				summary: { totalCount: 0 },
				updates: []
			});

			const result = await presenter.loadPublicProductDetailStateless({
				listingSlug: 'openquok-chart-demo',
				requestUrl: APPROVED_CHART_URL,
				companyInformationPm: { config: { NAME: 'OpenQuok' } },
				marketingInformationPm: null
			});

			const posts = result!.productVm.postGroups[0]!.posts;
			const tiktok = posts.find((p) => p.platform === 'tiktok');
			const instagram = posts.find((p) => p.platform === 'instagram');
			expect(tiktok).toMatchObject({
				mediaKind: 'video',
				previewImageUrl: 'https://cdn.example.test/launch-showcase/tiktok-cover.webp',
				displayMode: 'apiFallback'
			});
			expect(instagram).toMatchObject({
				mediaKind: 'image',
				previewImageUrl: 'https://cdn.example.test/launch-showcase/ig-feed.webp',
				displayMode: 'embed'
			});
		});

		it('should preserve preview URLs when owner client preview succeeds', async () => {
			const productVm = visualVm();
			vi.mocked(authenticationRepository.checkAuth).mockResolvedValue(undefined);
			vi.mocked(authenticationRepository.isAuthenticated).mockReturnValue(true);
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(productVm);

			await presenter.loadOwnerPreviewOnClient({ listingSlug: 'openquok-chart-demo' });

			const tiktok = presenter.clientProductVm?.postGroups[0]?.posts.find(
				(p) => p.platform === 'tiktok'
			);
			expect(tiktok?.previewImageUrl).toBe(
				'https://cdn.example.test/launch-showcase/tiktok-cover.webp'
			);
		});
	});

	describe('when an approved listing has two Facebook chart posts', () => {
		const twoGroupVm = () =>
			GetLaunchProductPageWithSecondFacebookPostGroupStub({
				listingOrganizationId: 'org-owner-1'
			});

		it('should sync isolated community note panels per post group for the listing owner', () => {
			const productVm = twoGroupVm();
			workspaceSettingsPresenter.currentWorkspaceId = 'org-owner-1';
			presenter.setLoggedInContext(true);

			presenter.syncPostGroupPanels({
				productVm,
				isLoggedIn: true,
				signInReturnPath: '/products/openquok-chart-demo',
				showComposer: true
			});

			const launchPanel = presenter.postGroupCommunityPanel('post-group-fb-launch');
			const followUpPanel = presenter.postGroupCommunityPanel('post-group-fb-follow-up');
			expect(launchPanel?.postGroupId).toBe('post-group-fb-launch');
			expect(followUpPanel?.postGroupId).toBe('post-group-fb-follow-up');
			expect(launchPanel?.canShowComposerOwnListingMessage).toBe(true);
			expect(followUpPanel?.canShowComposerOwnListingMessage).toBe(true);
			expect(launchPanel?.canShowComposerLoggedIn).toBe(false);
			expect(followUpPanel?.canShowComposerLoggedIn).toBe(false);

			const bindings = presenter.postGroupCommunityBindingsByPostGroupId;
			expect(Object.keys(bindings).sort()).toEqual([
				'post-group-fb-follow-up',
				'post-group-fb-launch'
			]);
		});

		it('should hydrate each panel from that post group communityNotes only', () => {
			const productVm = twoGroupVm();
			workspaceSettingsPresenter.currentWorkspaceId = 'org-visitor';
			authState.currentUser = { id: 'visitor-user' };
			presenter.setLoggedInContext(true);

			presenter.syncPostGroupPanels({
				productVm,
				isLoggedIn: true,
				signInReturnPath: '/products/openquok-chart-demo',
				showComposer: true
			});

			const launchHero = presenter.postGroupCommunityPanel('post-group-fb-launch')?.hero;
			const followUpHero = presenter.postGroupCommunityPanel('post-group-fb-follow-up')?.hero;
			expect(launchHero?.id).toBe('note-on-fb-launch-group');
			expect(followUpHero?.id).toBe('note-on-fb-follow-up-group');
			expect(launchHero?.body).toContain('first Facebook chart post group');
			expect(followUpHero?.body).toContain('second Facebook chart post group');
		});

		it('should let a visitor compose a note and rate peers when showComposer is enabled', () => {
			const productVm = twoGroupVm();
			workspaceSettingsPresenter.currentWorkspaceId = 'org-visitor';
			authState.currentUser = { id: 'visitor-user' };
			presenter.setLoggedInContext(true);

			presenter.syncPostGroupPanels({
				productVm,
				isLoggedIn: true,
				signInReturnPath: '/products/openquok-chart-demo',
				showComposer: true
			});

			const followUpPanel = presenter.postGroupCommunityPanel('post-group-fb-follow-up');
			expect(followUpPanel?.canShowComposerLoggedIn).toBe(true);
			expect(followUpPanel?.canShowComposerOwnListingMessage).toBe(false);
			const peerNote = followUpPanel?.hero;
			expect(peerNote).toBeDefined();
			if (!peerNote) return;
			expect(
				presenter.postGroupCommunityHandlers('post-group-fb-follow-up')?.canRateNote(peerNote)
			).toBe(true);
		});

		it('should hide the composer when showComposer is false', () => {
			const productVm = twoGroupVm();
			workspaceSettingsPresenter.currentWorkspaceId = 'org-visitor';
			presenter.setLoggedInContext(true);

			presenter.syncPostGroupPanels({
				productVm,
				isLoggedIn: true,
				signInReturnPath: '/products/preview/token',
				showComposer: false
			});

			const panel = presenter.postGroupCommunityPanel('post-group-fb-launch');
			expect(panel?.canShowComposerLoggedIn).toBe(false);
			expect(panel?.canShowComposerSignInPrompt).toBe(false);
			expect(panel?.canShowComposerOwnListingMessage).toBe(false);
		});

		it('should drop bindings for post groups removed from the product VM', () => {
			const productVm = twoGroupVm();
			presenter.syncPostGroupPanels({
				productVm,
				isLoggedIn: false,
				signInReturnPath: '/products/openquok-chart-demo',
				showComposer: true
			});
			expect(Object.keys(presenter.postGroupCommunityBindingsByPostGroupId)).toHaveLength(2);

			const singleGroupVm = GetLaunchProductPageWithSecondFacebookPostGroupStub({
				listingOrganizationId: 'org-owner-1',
				postGroups: [twoGroupVm().postGroups[0]!]
			});
			presenter.syncPostGroupPanels({
				productVm: singleGroupVm,
				isLoggedIn: false,
				signInReturnPath: '/products/openquok-chart-demo',
				showComposer: true
			});

			expect(Object.keys(presenter.postGroupCommunityBindingsByPostGroupId)).toEqual([
				'post-group-fb-launch'
			]);
			expect(presenter.postGroupCommunityPanel('post-group-fb-follow-up')).toBeNull();
		});
	});

	describe('when the owner opens a deferred private preview in the browser', () => {
		it('should load the product on the client after SSR omitted the VM', () => {
			expect(
				presenter.shouldLoadOwnerPreviewOnClient({
					browser: true,
					deferOwnerPreviewLoad: true,
					serverProductVm: null
				})
			).toBe(true);

			expect(
				presenter.shouldLoadOwnerPreviewOnClient({
					browser: false,
					deferOwnerPreviewLoad: true,
					serverProductVm: null
				})
			).toBe(false);
		});

		it('should show loading until the client fetch settles', () => {
			presenter.clientPreviewLoading = true;
			expect(
				presenter.loadingPreviewState({
					deferOwnerPreviewLoad: true,
					productVm: null
				})
			).toBe(true);
			expect(
				presenter.previewUnavailableState({
					deferOwnerPreviewLoad: true,
					productVm: null
				})
			).toBe(false);
		});

		it('should surface unavailable when the client preview fails', () => {
			presenter.clientPreviewFailed = true;
			expect(
				presenter.previewUnavailableState({
					deferOwnerPreviewLoad: true,
					productVm: null
				})
			).toBe(true);
		});

		it('should fail preview when the session is not authenticated', async () => {
			vi.mocked(authenticationRepository.checkAuth).mockResolvedValue(undefined);
			vi.mocked(authenticationRepository.isAuthenticated).mockReturnValue(false);

			await presenter.loadOwnerPreviewOnClient({ listingSlug: 'openquok-chart-demo' });

			expect(presenter.clientPreviewFailed).toBe(true);
			expect(presenter.clientProductVm).toBeNull();
			expect(launchShowcaseRepository.getProductBySlug).not.toHaveBeenCalled();
		});

		it('should fail preview when the listing cannot be loaded', async () => {
			vi.mocked(authenticationRepository.checkAuth).mockResolvedValue(undefined);
			vi.mocked(authenticationRepository.isAuthenticated).mockReturnValue(true);
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(null);

			await presenter.loadOwnerPreviewOnClient({ listingSlug: 'missing-slug' });

			expect(presenter.clientPreviewFailed).toBe(true);
			expect(presenter.clientProductVm).toBeNull();
		});

		it('should store the product VM when preview succeeds', async () => {
			const productVm = GetSuccessfulLaunchProductPageVmStub();
			vi.mocked(authenticationRepository.checkAuth).mockResolvedValue(undefined);
			vi.mocked(authenticationRepository.isAuthenticated).mockReturnValue(true);
			vi.mocked(launchShowcaseRepository.getProductBySlug).mockResolvedValue(productVm);

			await presenter.loadOwnerPreviewOnClient({ listingSlug: 'openquok-chart-demo' });

			expect(launchShowcaseRepository.getProductBySlug).toHaveBeenCalledWith('openquok-chart-demo', {
				organizationId: undefined
			});
			expect(presenter.clientProductVm).toEqual(productVm);
			expect(presenter.clientPreviewFailed).toBe(false);
		});
	});
});