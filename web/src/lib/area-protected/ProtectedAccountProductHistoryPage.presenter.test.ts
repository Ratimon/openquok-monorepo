import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';

import { describe, expect, it, vi, beforeEach } from 'vitest';

import { ProtectedAccountProductHistoryPagePresenter } from '$lib/area-protected/ProtectedAccountProductHistoryPage.presenter.svelte';

import { GetSuccessfulLaunchOwnerOverviewStub } from '$tests/utils/GetSuccessfulLaunchOwnerVmStub';
import { GetSuccessfulLaunchProductPageVmStub } from '$tests/utils/GetSuccessfulLaunchProductPageVmStub';

describe('ProtectedAccountProductHistoryPagePresenter', () => {
	let repository: LaunchShowcaseRepository;
	let presenter: ProtectedAccountProductHistoryPagePresenter;

	beforeEach(() => {
		repository = {
			getProductBySlug: vi.fn(),
			deleteListedShowcasePost: vi.fn()
		} as unknown as LaunchShowcaseRepository;
		presenter = new ProtectedAccountProductHistoryPagePresenter(repository);
	});

	describe('when post history loads', () => {
		it('should store the owner-scoped product VM', async () => {
			const productVm = GetSuccessfulLaunchProductPageVmStub();
			vi.mocked(repository.getProductBySlug).mockResolvedValue(productVm);

			await presenter.loadHistory({
				listingSlug: 'openquok-chart-demo',
				workspaceId: 'org-1'
			});

			expect(repository.getProductBySlug).toHaveBeenCalledWith('openquok-chart-demo', {
				organizationId: 'org-1'
			});
			expect(presenter.productVm).toEqual(productVm);
		});
	});

	describe('when the owner removes a listed post', () => {
		it('should call deleteListedShowcasePost with workspace scope', async () => {
			vi.mocked(repository.deleteListedShowcasePost).mockResolvedValue({ ok: true });

			const result = await presenter.deleteListedPost({
				organizationId: 'org-1',
				entryId: 'entry-1',
				showcasePostId: 'post-1',
				platformLabel: 'TikTok'
			});

			expect(result.success).toBe(true);
			expect(repository.deleteListedShowcasePost).toHaveBeenCalledWith({
				organizationId: 'org-1',
				entryId: 'entry-1',
				showcasePostId: 'post-1'
			});
		});
	});

	describe('when building header actions', () => {
		it('should expose add-post for approved listings with post groups', () => {
			const overview = GetSuccessfulLaunchOwnerOverviewStub();
			const headerVm = presenter.historyHeaderVm({
				listingSlug: 'openquok-chart-demo',
				overview,
				productVm: GetSuccessfulLaunchProductPageVmStub(),
				overviewEntryId: overview.entry.id
			});

			expect(headerVm.canAddPost).toBe(true);
			expect(headerVm.addPostHref).toContain('add-post');
		});
	});
});