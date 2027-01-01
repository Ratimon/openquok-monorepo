import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import { describe, expect, it, vi } from 'vitest';

import { ProtectedAccountProductLayoutPagePresenter } from '$lib/area-protected/ProtectedAccountProductLayoutPage.presenter.svelte';

import { GetSuccessfulLaunchWorkspaceEntryStub } from '$tests/utils/GetSuccessfulLaunchOwnerVmStub';

describe('ProtectedAccountProductLayoutPagePresenter', () => {
	const layoutPresenter = new ProtectedAccountProductLayoutPagePresenter();

	describe('when the founder opens a listing in their workspace', () => {
		it('should show the product shell when the entry exists', () => {
			const ownerPresenter = {
				entries: [GetSuccessfulLaunchWorkspaceEntryStub()],
				overview: null,
				loading: false,
				loadEntries: vi.fn(),
				loadOverview: vi.fn(),
				loadWorkspaceSettings: vi.fn()
			} as unknown as LaunchShowcaseOwnerPresenter;

			const vm = layoutPresenter.layoutPageVm({
				listingSlug: 'openquok-chart-demo',
				workspaceId: 'org-1',
				ownerPresenter
			});

			expect(vm.showShell).toBe(true);
			expect(vm.showNotFound).toBe(false);
			expect(vm.productTitle).toBe('OpenQuok Chart Demo');
		});

		it('should sync owner loads from syncListingContext', () => {
			const ownerPresenter = {
				loadEntries: vi.fn(),
				loadOverview: vi.fn(),
				loadWorkspaceSettings: vi.fn()
			} as unknown as LaunchShowcaseOwnerPresenter;

			layoutPresenter.syncListingContext({
				workspaceId: 'org-1',
				listingSlug: 'openquok-chart-demo',
				ownerPresenter
			});

			expect(ownerPresenter.loadEntries).toHaveBeenCalledWith('org-1');
			expect(ownerPresenter.loadOverview).toHaveBeenCalledWith('org-1', 'openquok-chart-demo');
			expect(ownerPresenter.loadWorkspaceSettings).toHaveBeenCalledWith('org-1');
		});
	});
});