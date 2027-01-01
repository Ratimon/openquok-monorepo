import type { AutoLaunchProductsPresenter } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import { describe, expect, it, vi, beforeEach } from 'vitest';

import { ProtectedAccountProductFaqPagePresenter } from '$lib/area-protected/ProtectedAccountProductFaqPage.presenter.svelte';

import { GetSuccessfulLaunchOwnerOverviewStub } from '$tests/utils/GetSuccessfulLaunchOwnerVmStub';

describe('ProtectedAccountProductFaqPagePresenter', () => {
	let repository: LaunchShowcaseRepository;
	let autoLaunchProductsPresenter: AutoLaunchProductsPresenter;
	let launchShowcaseOwnerPresenter: LaunchShowcaseOwnerPresenter;
	let presenter: ProtectedAccountProductFaqPagePresenter;

	beforeEach(() => {
		repository = {
			getProductReviews: vi.fn()
		} as unknown as LaunchShowcaseRepository;
		autoLaunchProductsPresenter = {
			editingProfileVm: null,
			loadProfiles: vi.fn(),
			openEditComposer: vi.fn(),
			saveProfile: vi.fn()
		} as unknown as AutoLaunchProductsPresenter;
		launchShowcaseOwnerPresenter = {
			overview: GetSuccessfulLaunchOwnerOverviewStub(),
			loadOverview: vi.fn()
		} as unknown as LaunchShowcaseOwnerPresenter;
		presenter = new ProtectedAccountProductFaqPagePresenter(
			repository,
			autoLaunchProductsPresenter,
			launchShowcaseOwnerPresenter
		);
	});

	describe('when product reviews load for FAQ seeding', () => {
		it('should store a reviews summary when the product has ratings', async () => {
			vi.mocked(repository.getProductReviews).mockResolvedValue({
				summary: { reviewCount: 3, averageRating: 4.5 }
			} as Awaited<ReturnType<LaunchShowcaseRepository['getProductReviews']>>);

			await presenter.loadProductReviews('openquok-chart-demo');

			expect(repository.getProductReviews).toHaveBeenCalledWith('openquok-chart-demo');
			expect(presenter.reviewsSummary).toEqual({
				reviewCount: 3,
				averageRating: 4.5
			});
		});
	});

	describe('when the listing is approved', () => {
		it('should expose a public FAQ anchor link', () => {
			const overview = GetSuccessfulLaunchOwnerOverviewStub();
			const vm = presenter.faqPageVm({
				listingSlug: overview.entry.slug,
				entryStatus: overview.entry.status
			});

			expect(vm.publicFaqHref).toContain('#product-faq');
			expect(vm.publicFaqHref).toContain(overview.entry.slug);
		});
	});
});