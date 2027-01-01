import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import { describe, expect, it } from 'vitest';

import { ProtectedAccountProductAddPostPagePresenter } from '$lib/area-protected/ProtectedAccountProductAddPostPage.presenter.svelte';

import { GetSuccessfulLaunchOwnerOverviewStub } from '$tests/utils/GetSuccessfulLaunchOwnerVmStub';

const APPROVED_CHART_SLUG = 'openquok-chart-demo';

describe('ProtectedAccountProductAddPostPagePresenter', () => {
	const presenter = new ProtectedAccountProductAddPostPagePresenter();

	describe('when the owner lists another TikTok video on an approved chart product', () => {
		it('should show the add-post flow on /account/products/openquok-chart-demo/add-post', () => {
			const ownerPresenter = {
				overview: GetSuccessfulLaunchOwnerOverviewStub({
					entry: {
						id: 'entry-openquok-chart-demo',
						slug: APPROVED_CHART_SLUG,
						status: 'approved',
						launchSku: 'standard',
						targetLaunchSku: 'standard',
						productProfileId: 'profile-1',
						productName: 'OpenQuok Chart Demo',
						approvedAt: '2026-03-01T00:00:00.000Z',
						websiteFollow: true
					}
				}),
				loading: false
			} as LaunchShowcaseOwnerPresenter;

			const vm = presenter.addPostPageVm({
				listingSlug: APPROVED_CHART_SLUG,
				workspaceId: 'org-openquok-chart-demo',
				ownerPresenter
			});

			expect(vm.overviewMatchesRoute).toBe(true);
			expect(vm.canAddPost).toBe(true);
			expect(vm.showAddPostFlow).toBe(true);
			expect(vm.oauthReturnTo).toBe('/account/products/openquok-chart-demo/add-post');
		});
	});

	describe('when the owner opens add-post for a slug that does not match the loaded listing', () => {
		it('should hide the TikTok import flow for /account/products/wrong-slug/add-post', () => {
			const ownerPresenter = {
				overview: GetSuccessfulLaunchOwnerOverviewStub({
					entry: {
						id: 'entry-openquok-chart-demo',
						slug: APPROVED_CHART_SLUG,
						status: 'approved',
						launchSku: 'standard',
						targetLaunchSku: 'standard',
						productProfileId: 'profile-1',
						productName: 'OpenQuok Chart Demo',
						approvedAt: '2026-03-01T00:00:00.000Z',
						websiteFollow: true
					}
				}),
				loading: false
			} as LaunchShowcaseOwnerPresenter;

			const vm = presenter.addPostPageVm({
				listingSlug: 'wrong-slug',
				workspaceId: 'org-openquok-chart-demo',
				ownerPresenter
			});

			expect(vm.overviewMatchesRoute).toBe(false);
			expect(vm.showAddPostFlow).toBe(false);
		});
	});
});