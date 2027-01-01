import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';

import { describe, expect, it, vi, beforeEach } from 'vitest';

import { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import {
	GetDraftLaunchWorkspaceEntryStub,
	GetSuccessfulLaunchOwnerOverviewStub,
	GetSuccessfulLaunchWorkspaceEntryStub,
	GetSuccessfulLaunchWorkspaceSettingsStub
} from '$tests/utils/GetSuccessfulLaunchOwnerVmStub';
vi.mock('$lib/ui/sonner', () => ({
	toast: { error: vi.fn(), success: vi.fn() }
}));

describe('LaunchShowcaseOwnerPresenter', () => {
	let repository: LaunchShowcaseRepository;
	let presenter: LaunchShowcaseOwnerPresenter;

	beforeEach(() => {
		repository = {
			listWorkspaceEntries: vi.fn(),
			getOwnerOverview: vi.fn(),
			getWorkspaceSettings: vi.fn(),
			importPostToWorkspaceEntry: vi.fn(),
			deleteWorkspaceEntry: vi.fn()
		} as unknown as LaunchShowcaseRepository;
		presenter = new LaunchShowcaseOwnerPresenter(repository);
	});

	describe('when a founder loads workspace listings', () => {
		it('should replace entries after listWorkspaceEntries succeeds', async () => {
			const entries = [
				GetSuccessfulLaunchWorkspaceEntryStub(),
				GetDraftLaunchWorkspaceEntryStub()
			];
			vi.mocked(repository.listWorkspaceEntries).mockResolvedValue(entries);

			await presenter.loadEntries('org-1');

			expect(repository.listWorkspaceEntries).toHaveBeenCalledWith('org-1');
			expect(presenter.entries).toEqual(entries);
			expect(presenter.loading).toBe(false);
		});
	});

	describe('when a founder opens a listing overview', () => {
		it('should store the owner overview VM', async () => {
			const overview = GetSuccessfulLaunchOwnerOverviewStub();
			vi.mocked(repository.getOwnerOverview).mockResolvedValue(overview);

			await presenter.loadOverview('org-1', 'openquok-chart-demo');

			expect(presenter.overview).toEqual(overview);
		});
	});

	describe('when a founder imports another post', () => {
		it('should reload overview after a successful import', async () => {
			const overview = GetSuccessfulLaunchOwnerOverviewStub();
			vi.mocked(repository.importPostToWorkspaceEntry).mockResolvedValue({
				showcasePostId: 'post-1',
				postGroupId: 'group-1'
			});
			vi.mocked(repository.getOwnerOverview).mockResolvedValue(overview);

			const result = await presenter.importPostToWorkspaceEntry({
				organizationId: 'org-1',
				entryId: 'entry-1',
				listingSlug: 'openquok-chart-demo',
				postUrl: 'https://www.tiktok.com/@openquok/video/1',
				integrationId: 'integration-tiktok'
			});

			expect(result.ok).toBe(true);
			expect(repository.getOwnerOverview).toHaveBeenCalledWith('org-1', 'openquok-chart-demo');
		});
	});

	describe('when the owner deletes a product listing from My products', () => {
		it('should remove that listing from the hub entries list when delete succeeds', async () => {
			presenter.entries = [
				GetSuccessfulLaunchWorkspaceEntryStub({ id: 'entry-keep' }),
				GetSuccessfulLaunchWorkspaceEntryStub({ id: 'entry-remove', slug: 'remove-me' })
			];
			vi.mocked(repository.deleteWorkspaceEntry).mockResolvedValue({ ok: true });

			const result = await presenter.deleteWorkspaceEntry('org-1', 'entry-remove');

			expect(result.ok).toBe(true);
			expect(presenter.entries.map((e) => e.id)).toEqual(['entry-keep']);
		});
	});

	describe('when workspace launch settings load', () => {
		it('should expose entitlements on workspaceSettings', async () => {
			const settings = GetSuccessfulLaunchWorkspaceSettingsStub();
			vi.mocked(repository.getWorkspaceSettings).mockResolvedValue(settings);

			await presenter.loadWorkspaceSettings('org-1');

			expect(presenter.workspaceSettings).toEqual(settings);
		});
	});

	describe('when clearing workspace context', () => {
		it('should empty entries without calling the repository', () => {
			presenter.entries = [GetSuccessfulLaunchWorkspaceEntryStub()];
			presenter.clearWorkspaceEntries();
			expect(presenter.entries).toEqual([]);
		});
	});
});