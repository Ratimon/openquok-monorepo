import type { ExtensionsHubPresenter } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { ListingRepository } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';

import { describe, it, expect, vi, beforeAll } from 'vitest';

import {
	PublicPlaybookBySlugPagePresenter,
	PublicPlaybooksPagePresenter
} from '$lib/area-public/PublicPlaybooksPage.presenter.svelte';

import { GetFailedPlaybookMutationPmStub } from '$tests/utils/GetFailedPlaybookMutationPmStub';
import { GetSuccessfulPlaybookBookmarksPmStub } from '$tests/utils/GetSuccessfulPlaybookBookmarksPmStub';
import { GetSuccessfulPlaybookCommentsVmStub } from '$tests/utils/GetSuccessfulPlaybookCommentsVmStub';
import { GetSuccessfulPlaybookDetailVmStub } from '$tests/utils/GetSuccessfulPlaybookDetailVmStub';
import { GetSuccessfulPlaybookMutationPmStub } from '$tests/utils/GetSuccessfulPlaybookMutationPmStub';
import { GetSuccessfulPlaybooksHubVmStub } from '$tests/utils/GetSuccessfulPlaybooksHubVmStub';

describe('PublicPlaybooksPagePresenter', () => {
	let extensionsHubPresenter: ExtensionsHubPresenter;
	let extensionsHubRepository: ListingRepository;
	let presenter: PublicPlaybooksPagePresenter;

	beforeAll(() => {
		extensionsHubPresenter = {
			filterAndSortStacks: vi.fn(),
			loadStacksHubStateless: vi.fn(),
			loadPublishedStacksVm: vi.fn()
		} as unknown as ExtensionsHubPresenter;

		extensionsHubRepository = {
			getMyBookmarks: vi.fn(),
			addBookmark: vi.fn(),
			removeBookmark: vi.fn()
		} as unknown as ListingRepository;

		presenter = new PublicPlaybooksPagePresenter(extensionsHubPresenter, extensionsHubRepository);
	});

	describe('when a visitor browses the playbooks catalog', () => {
		it('should parse sort and search from the hub URL query', () => {
			const filters = presenter.parseFiltersFromUrl(
				new URLSearchParams('sort=popular&search=workflow')
			);

			expect(filters).toEqual({ sort: 'popular', search: 'workflow' });
		});

		it('should default sort to newest when the query param is invalid', () => {
			const filters = presenter.parseFiltersFromUrl(new URLSearchParams('sort=invalid'));

			expect(filters).toEqual({ sort: 'newest' });
		});

		it('should build a category hub URL when the visitor changes sort', () => {
			const url = presenter.buildFilterUrl(
				{ sort: 'newest', category: 'automation' },
				{ sort: 'popular' }
			);

			expect(url).toBe('/playbooks/categories/automation?sort=popular');
		});

		it('should delegate in-browser filtering to the extensions hub presenter', () => {
			const hubStub = GetSuccessfulPlaybooksHubVmStub();
			const filteredStacks = [hubStub.stacks[0]];

			(extensionsHubPresenter.filterAndSortStacks as ReturnType<typeof vi.fn>).mockReturnValue(
				filteredStacks
			);

			const filters = { sort: 'newest' as const, category: 'automation' };
			const result = presenter.applyClientFilters(hubStub.stacks, filters);

			expect(extensionsHubPresenter.filterAndSortStacks).toHaveBeenCalledWith(
				hubStub.stacks,
				filters,
				undefined
			);
			expect(result).toEqual(filteredStacks);
		});

		it('should load hub data without mutating presenter state', async () => {
			const hubStub = GetSuccessfulPlaybooksHubVmStub();

			(extensionsHubPresenter.loadStacksHubStateless as ReturnType<typeof vi.fn>).mockResolvedValue(
				hubStub
			);

			const result = await presenter.loadPlaybooksHubStateless({ limit: 25 });

			expect(extensionsHubPresenter.loadStacksHubStateless).toHaveBeenCalledWith({ limit: 25 });
			expect(result).toEqual(hubStub);
			expect(result.stacks).toHaveLength(2);
			expect(result.totalCount).toBe(2);
		});

		it('should load published playbooks for embeds and search', async () => {
			const hubStub = GetSuccessfulPlaybooksHubVmStub();

			(extensionsHubPresenter.loadPublishedStacksVm as ReturnType<typeof vi.fn>).mockResolvedValue({
				stacks: hubStub.stacks,
				count: hubStub.totalCount
			});

			const result = await presenter.loadPublishedPlaybooksStateless({
				limit: 10,
				searchTerm: 'workflow'
			});

			expect(extensionsHubPresenter.loadPublishedStacksVm).toHaveBeenCalledWith({
				limit: 10,
				fetch: undefined,
				searchTerm: 'workflow'
			});
			expect(result.playbooks).toEqual(hubStub.stacks);
			expect(result.count).toBe(2);
		});

		it('should default published list limit to 50 when omitted', async () => {
			(extensionsHubPresenter.loadPublishedStacksVm as ReturnType<typeof vi.fn>).mockResolvedValue({
				stacks: [],
				count: 0
			});

			await presenter.loadPublishedPlaybooksStateless({});

			expect(extensionsHubPresenter.loadPublishedStacksVm).toHaveBeenCalledWith({
				limit: 50,
				fetch: undefined,
				searchTerm: undefined
			});
		});
	});

	describe('when a signed-in visitor bookmarks playbooks from the hub', () => {
		it('should hydrate bookmark flags from the server list', async () => {
			(extensionsHubRepository.getMyBookmarks as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookBookmarksPmStub()
			);

			const result = await presenter.loadBookmarkedIdsMap();

			expect(extensionsHubRepository.getMyBookmarks).toHaveBeenCalledWith(undefined);
			expect(result).toEqual({
				'stack-1': true,
				'stack-2': true
			});
		});

		it('should add a bookmark and return success', async () => {
			(extensionsHubRepository.addBookmark as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const result = await presenter.toggleBookmark('stack-1', true);

			expect(extensionsHubRepository.addBookmark).toHaveBeenCalledWith('stack-1');
			expect(result).toEqual({ ok: true, bookmarked: true });
		});

		it('should remove a bookmark and return success', async () => {
			(extensionsHubRepository.removeBookmark as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const result = await presenter.toggleBookmark('stack-1', false);

			expect(extensionsHubRepository.removeBookmark).toHaveBeenCalledWith('stack-1');
			expect(result).toEqual({ ok: true, bookmarked: false });
		});

		it('should surface repository errors when bookmarking fails', async () => {
			(extensionsHubRepository.addBookmark as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetFailedPlaybookMutationPmStub('Failed to bookmark extension.')
			);

			const result = await presenter.toggleBookmark('stack-1', true);

			expect(result).toEqual({ ok: false, error: 'Failed to bookmark extension.' });
		});
	});
});

describe('PublicPlaybookBySlugPagePresenter', () => {
	let extensionsHubPresenter: ExtensionsHubPresenter;
	let extensionsHubRepository: ListingRepository;
	let presenter: PublicPlaybookBySlugPagePresenter;

	beforeAll(() => {
		extensionsHubPresenter = {
			loadPublishedStackBySlugVm: vi.fn(),
			loadListingCommentsVm: vi.fn()
		} as unknown as ExtensionsHubPresenter;

		extensionsHubRepository = {
			trackView: vi.fn(),
			incrementLikes: vi.fn(),
			createListingComment: vi.fn(),
			upsertListingRating: vi.fn(),
			addBookmark: vi.fn(),
			removeBookmark: vi.fn()
		} as unknown as ListingRepository;

		presenter = new PublicPlaybookBySlugPagePresenter(extensionsHubPresenter, extensionsHubRepository);
	});

	describe('when a visitor opens a creator playbook', () => {
		it('should load playbook detail by slug', async () => {
			const playbookVm = GetSuccessfulPlaybookDetailVmStub();

			(extensionsHubPresenter.loadPublishedStackBySlugVm as ReturnType<typeof vi.fn>).mockResolvedValue(
				playbookVm
			);

			const result = await presenter.loadPlaybookBySlugStateless({ slug: 'test-playbook' });

			expect(extensionsHubPresenter.loadPublishedStackBySlugVm).toHaveBeenCalledWith(
				'test-playbook',
				undefined
			);
			expect(result).toEqual(playbookVm);
		});

		it('should return null when the slug does not exist', async () => {
			(extensionsHubPresenter.loadPublishedStackBySlugVm as ReturnType<typeof vi.fn>).mockResolvedValue(
				null
			);

			const result = await presenter.loadPlaybookBySlugStateless({ slug: 'missing-playbook' });

			expect(result).toBeNull();
		});

		it('should hide the playbook when the URL creator slug does not match the owner', async () => {
			const playbookVm = GetSuccessfulPlaybookDetailVmStub();

			(extensionsHubPresenter.loadPublishedStackBySlugVm as ReturnType<typeof vi.fn>).mockResolvedValue(
				playbookVm
			);

			const result = await presenter.loadPlaybookBySlugStateless({
				slug: 'test-playbook',
				userSlug: 'other-user'
			});

			expect(result).toBeNull();
		});

		it('should show the playbook when the URL creator slug matches the owner', async () => {
			const playbookVm = GetSuccessfulPlaybookDetailVmStub();

			(extensionsHubPresenter.loadPublishedStackBySlugVm as ReturnType<typeof vi.fn>).mockResolvedValue(
				playbookVm
			);

			const result = await presenter.loadPlaybookBySlugStateless({
				slug: 'test-playbook',
				userSlug: 'testuser'
			});

			expect(result).toEqual(playbookVm);
		});
	});

	describe('when a visitor engages with a playbook', () => {
		it('should record a view successfully', async () => {
			(extensionsHubRepository.trackView as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const result = await presenter.trackPlaybookView('stack-1');

			expect(extensionsHubRepository.trackView).toHaveBeenCalledWith('stack-1');
			expect(result).toEqual({ ok: true });
		});

		it('should report errors when view tracking fails', async () => {
			(extensionsHubRepository.trackView as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetFailedPlaybookMutationPmStub('Failed to record view.')
			);

			const result = await presenter.trackPlaybookView('stack-1');

			expect(result).toEqual({ ok: false, error: 'Failed to record view.' });
		});

		it('should like a playbook and clear submitting state', async () => {
			(extensionsHubRepository.incrementLikes as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const pending = presenter.trackPlaybookLike('stack-1');
			expect(presenter.submittingLike).toBe(true);

			const result = await pending;

			expect(presenter.submittingLike).toBe(false);
			expect(extensionsHubRepository.incrementLikes).toHaveBeenCalledWith('stack-1');
			expect(result).toEqual({ ok: true });
		});
	});

	describe('when a visitor discusses a playbook', () => {
		it('should load comments for the listing', async () => {
			const commentsVm = GetSuccessfulPlaybookCommentsVmStub();

			(extensionsHubPresenter.loadListingCommentsVm as ReturnType<typeof vi.fn>).mockResolvedValue(
				commentsVm
			);

			const result = await presenter.loadListingCommentsStateless({ listingId: 'stack-1' });

			expect(extensionsHubPresenter.loadListingCommentsVm).toHaveBeenCalledWith('stack-1', undefined);
			expect(result).toEqual(commentsVm);
			expect(result).toHaveLength(2);
		});

		it('should post a comment and clear submitting state', async () => {
			(extensionsHubRepository.createListingComment as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const pending = presenter.submitListingComment({
				listingId: 'stack-1',
				content: 'Nice playbook',
				parentId: null
			});
			expect(presenter.submittingComment).toBe(true);

			const result = await pending;

			expect(presenter.submittingComment).toBe(false);
			expect(extensionsHubRepository.createListingComment).toHaveBeenCalledWith({
				listingId: 'stack-1',
				content: 'Nice playbook',
				parentId: null
			});
			expect(result).toEqual({ ok: true });
		});

		it('should submit a star rating and clear submitting state', async () => {
			(extensionsHubRepository.upsertListingRating as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const pending = presenter.submitListingRating('stack-1', 5);
			expect(presenter.submittingRating).toBe(true);

			const result = await pending;

			expect(presenter.submittingRating).toBe(false);
			expect(extensionsHubRepository.upsertListingRating).toHaveBeenCalledWith('stack-1', 5);
			expect(result).toEqual({ ok: true });
		});
	});

	describe('when a visitor bookmarks a playbook from the detail page', () => {
		it('should add a bookmark and include the bookmarked flag', async () => {
			(extensionsHubRepository.addBookmark as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const pending = presenter.toggleBookmark('stack-1', true);
			expect(presenter.submittingBookmark).toBe(true);

			const result = await pending;

			expect(presenter.submittingBookmark).toBe(false);
			expect(extensionsHubRepository.addBookmark).toHaveBeenCalledWith('stack-1');
			expect(result).toEqual({ ok: true, bookmarked: true });
		});

		it('should remove a bookmark and include the bookmarked flag', async () => {
			(extensionsHubRepository.removeBookmark as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetSuccessfulPlaybookMutationPmStub()
			);

			const result = await presenter.toggleBookmark('stack-1', false);

			expect(extensionsHubRepository.removeBookmark).toHaveBeenCalledWith('stack-1');
			expect(result).toEqual({ ok: true, bookmarked: false });
		});

		it('should return an error without a bookmarked flag when bookmarking fails', async () => {
			(extensionsHubRepository.addBookmark as ReturnType<typeof vi.fn>).mockResolvedValue(
				GetFailedPlaybookMutationPmStub('Failed to bookmark extension.')
			);

			const result = await presenter.toggleBookmark('stack-1', true);

			expect(result).toEqual({ ok: false, error: 'Failed to bookmark extension.' });
		});
	});
});