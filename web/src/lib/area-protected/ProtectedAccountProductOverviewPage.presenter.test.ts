import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import { describe, expect, it } from 'vitest';

import { ProtectedAccountProductOverviewPagePresenter } from '$lib/area-protected/ProtectedAccountProductOverviewPage.presenter.svelte';

import {
	GetSuccessfulLaunchOwnerOverviewStub,
	GetSuccessfulLaunchWorkspaceSettingsStub
} from '$tests/utils/GetSuccessfulLaunchOwnerVmStub';

describe('ProtectedAccountProductOverviewPagePresenter', () => {
	function makePresenter(
		overview: LaunchShowcaseOwnerPresenter['overview'],
		loading = false
	) {
		const launchShowcaseOwnerPresenter = {
			overview,
			loading
		} as LaunchShowcaseOwnerPresenter;
		return new ProtectedAccountProductOverviewPagePresenter(launchShowcaseOwnerPresenter);
	}

	describe('when the listing is approved', () => {
		it('should offer add-post and hide draft resume card', () => {
			const presenter = makePresenter(GetSuccessfulLaunchOwnerOverviewStub());
			const vm = presenter.overviewPageVm(GetSuccessfulLaunchWorkspaceSettingsStub());

			expect(vm.canAddPost).toBe(true);
			expect(vm.addPostHref).toContain('/add-post');
			expect(vm.draftResumeCard).toBeNull();
		});
	});

	describe('when the listing is still a draft', () => {
		it('should show wizard resume and checkout when payment is due', () => {
			const overview = GetSuccessfulLaunchOwnerOverviewStub({
				entry: {
					id: 'entry-draft-acme',
					slug: 'acme-launch',
					status: 'draft',
					launchSku: 'free',
					targetLaunchSku: 'standard',
					productProfileId: 'profile-1',
					productName: 'Acme',
					approvedAt: null,
					websiteFollow: false
				}
			});
			const presenter = makePresenter(overview);
			const vm = presenter.overviewPageVm(GetSuccessfulLaunchWorkspaceSettingsStub());

			expect(vm.canAddPost).toBe(true);
			expect(vm.draftResumeCard?.continueHref).toContain('entryId=entry-draft-acme');
			expect(vm.draftResumeCard?.checkoutHref).toContain('entryId=entry-draft-acme');
		});
	});
});