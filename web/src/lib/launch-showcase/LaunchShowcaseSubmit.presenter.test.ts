import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import { describe, expect, it, vi, beforeEach } from 'vitest';

import { LaunchShowcaseSubmitPresenter } from '$lib/launch-showcase/LaunchShowcaseSubmit.presenter.svelte';

import {
	GetClosedLaunchShowcaseSubmitGateVmStub,
	GetNoteOnlyLaunchShowcaseSubmitGateVmStub,
	GetOpenLaunchShowcaseSubmitGateVmStub
} from '$tests/utils/GetSuccessfulLaunchShowcaseSubmitGateVmStub';

vi.mock('$lib/ui/sonner', () => ({
	toast: {
		error: vi.fn(),
		success: vi.fn()
	}
}));

function workspaceEntry(
	overrides: Partial<LaunchShowcaseWorkspaceEntryViewModel> = {}
): LaunchShowcaseWorkspaceEntryViewModel {
	return {
		id: 'entry-draft-1',
		slug: 'acme-launch',
		status: 'draft',
		launchSku: 'free',
		targetLaunchSku: 'free',
		productProfileId: 'profile-1',
		productName: 'Acme',
		approvedAt: null,
		weeklyNewListingsUsed: 0,
		weeklyNewListingsLimit: null,
		...overrides
	};
}

describe('LaunchShowcaseSubmitPresenter', () => {
	let repository: LaunchShowcaseRepository;
	let presenter: LaunchShowcaseSubmitPresenter;

	beforeEach(() => {
		repository = {
			getSubmitGate: vi.fn(),
			isSlugAvailable: vi.fn(),
			upsertWorkspaceEntry: vi.fn(),
			queueWorkspaceEntry: vi.fn()
		} as unknown as LaunchShowcaseRepository;
		presenter = new LaunchShowcaseSubmitPresenter(repository);
		vi.clearAllMocks();
	});

	describe('when the founder refreshes submit gate state', () => {
		it('should load gate flags for the draft entry', async () => {
			vi.mocked(repository.getSubmitGate).mockResolvedValue(
				GetNoteOnlyLaunchShowcaseSubmitGateVmStub()
			);

			await presenter.refreshSubmitGate('org-1', 'entry-draft-1');

			expect(repository.getSubmitGate).toHaveBeenCalledWith('org-1', 'entry-draft-1');
			expect(presenter.submitGate?.noteSatisfied).toBe(true);
			expect(presenter.submitGate?.canQueue).toBe(false);
		});
	});

	describe('when the founder queues a listing after community participation', () => {
		const profilePayload = {
			name: 'Acme',
			tagline: null,
			description: null,
			websiteUrl: null,
			logoUrl: null,
			profileData: { slug: 'acme-launch' }
		};

		beforeEach(() => {
			presenter.listingSlug = 'acme-launch';
			presenter.launchSku = 'free';
			vi.mocked(repository.isSlugAvailable).mockResolvedValue(true);
			vi.mocked(repository.upsertWorkspaceEntry).mockResolvedValue(workspaceEntry());
		});

		it('should save as draft when the gate is not satisfied', async () => {
			vi.mocked(repository.getSubmitGate).mockResolvedValue(
				GetClosedLaunchShowcaseSubmitGateVmStub()
			);

			const result = await presenter.saveDraftAndQueue({
				organizationId: 'org-1',
				onSaveProfile: vi.fn().mockResolvedValue('profile-1'),
				profilePayload,
				queueAfterSave: true
			});

			expect(result.ok).toBe(true);
			if (!result.ok) return;
			expect(result.mode).toBe('draft');
			expect(result.submitBlockedByGate).toBe(true);
			expect(repository.queueWorkspaceEntry).not.toHaveBeenCalled();
		});

		it('should queue for review when note and rating requirements are met', async () => {
			vi.mocked(repository.getSubmitGate).mockResolvedValue(
				GetOpenLaunchShowcaseSubmitGateVmStub()
			);
			vi.mocked(repository.queueWorkspaceEntry).mockResolvedValue(
				workspaceEntry({ status: 'queued' })
			);

			const result = await presenter.saveDraftAndQueue({
				organizationId: 'org-1',
				onSaveProfile: vi.fn().mockResolvedValue('profile-1'),
				profilePayload,
				queueAfterSave: true
			});

			expect(result.ok).toBe(true);
			if (!result.ok) return;
			expect(result.mode).toBe('queued');
			expect(repository.queueWorkspaceEntry).toHaveBeenCalledWith(
				'org-1',
				'entry-draft-1',
				'free'
			);
		});
	});
});