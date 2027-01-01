import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type { WorkspaceSettingsPresenter } from '$lib/settings/WorkspaceSettings.presenter.svelte';

import { describe, expect, it, vi } from 'vitest';

import { ProtectedAccountProductsPagePresenter } from '$lib/area-protected/ProtectedAccountProductsPage.presenter.svelte';

import { GetSuccessfulLaunchWorkspaceEntryStub } from '$tests/utils/GetSuccessfulLaunchOwnerVmStub';

describe('ProtectedAccountProductsPagePresenter', () => {
	function makePresenter(workspaceId: string | null) {
		const workspaceSettingsPresenter = {
			currentWorkspaceId: workspaceId
		} as WorkspaceSettingsPresenter;

		const launchShowcaseOwnerPresenter = {
			entries: [GetSuccessfulLaunchWorkspaceEntryStub()],
			loading: false,
			clearWorkspaceEntries: vi.fn(),
			loadEntries: vi.fn()
		} as unknown as LaunchShowcaseOwnerPresenter;

		const pagePresenter = new ProtectedAccountProductsPagePresenter(
			workspaceSettingsPresenter,
			launchShowcaseOwnerPresenter
		);

		return { pagePresenter, launchShowcaseOwnerPresenter };
	}

	describe('when the founder switches workspaces on My products', () => {
		it('should load entries when a workspace is selected', () => {
			const { pagePresenter, launchShowcaseOwnerPresenter } = makePresenter('org-1');
			pagePresenter.syncWorkspaceEntries();
			expect(launchShowcaseOwnerPresenter.loadEntries).toHaveBeenCalledWith('org-1');
		});

		it('should clear entries when no workspace is selected', () => {
			const { pagePresenter, launchShowcaseOwnerPresenter } = makePresenter(null);
			pagePresenter.syncWorkspaceEntries();
			expect(launchShowcaseOwnerPresenter.clearWorkspaceEntries).toHaveBeenCalled();
			expect(launchShowcaseOwnerPresenter.loadEntries).not.toHaveBeenCalled();
		});

		it('should mirror owner presenter rows on entriesVm', () => {
			const { pagePresenter } = makePresenter('org-1');
			expect(pagePresenter.entriesVm[0]?.slug).toBe('openquok-chart-demo');
		});
	});
});