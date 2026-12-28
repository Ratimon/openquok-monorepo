import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseAdminSubmissionKind,
	LaunchShowcaseEntryStatus,
	LaunchShowcaseNoteRating,
	LaunchShowcaseSku
} from '$lib/launch-showcase/launch-showcase.types';
import { toast } from '$lib/ui/sonner';

export type LaunchShowcaseAdminQueueSubmitGateViewModel = {
	noteSatisfied: boolean;
	ratingSatisfied: boolean;
	gateCreditedForResubmit: boolean;
	noteRequiredAfter: string | null;
	waived: boolean;
};

export type LaunchShowcaseAdminQueueGateEvidenceViewModel = {
	note: {
		noteId: string;
		postGroupId: string;
		bodySnippet: string;
		createdAt: string;
		chartEntrySlug: string;
		chartProductName: string | null;
	} | null;
	rating: {
		noteId: string;
		rating: LaunchShowcaseNoteRating;
		createdAt: string;
		chartEntrySlug: string;
		chartProductName: string | null;
	} | null;
};

export type LaunchShowcaseAdminQueueRowViewModel = {
	id: string;
	slug: string;
	status: LaunchShowcaseEntryStatus;
	launchSku: LaunchShowcaseSku;
	organizationId: string;
	organizationName: string;
	productProfileId: string;
	productName: string | null;
	tagline: string | null;
	websiteUrl: string | null;
	submitterUserId: string;
	submitterEmail: string | null;
	submitterDisplayName: string | null;
	reviewQueuedAt: string | null;
	submissionKind: LaunchShowcaseAdminSubmissionKind;
	submitGate: LaunchShowcaseAdminQueueSubmitGateViewModel;
	gateEvidence: LaunchShowcaseAdminQueueGateEvidenceViewModel | null;
};

export class LaunchShowcaseAdminPresenter {
	loading = $state(false);
	rows = $state<LaunchShowcaseAdminQueueRowViewModel[]>([]);

	constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

	async loadQueue(): Promise<void> {
		this.loading = true;
		try {
			this.rows = await this.launchShowcaseRepository.listAdminQueue();
		} finally {
			this.loading = false;
		}
	}

	async review(
		entryId: string,
		status: 'approved' | 'rejected',
		options?: { rejectionReason?: string }
	): Promise<void> {
		const ok = await this.launchShowcaseRepository.reviewAdminEntry(entryId, status, options);
		if (!ok) {
			toast.error('Review update failed.');
			return;
		}
		this.rows = this.rows.filter((row) => row.id !== entryId);
		toast.success(status === 'approved' ? 'Listing approved.' : 'Listing rejected.');
	}
}