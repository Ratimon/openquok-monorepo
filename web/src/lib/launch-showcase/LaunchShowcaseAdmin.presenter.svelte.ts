import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseEntryStatus,
	LaunchShowcaseSku
} from '$lib/launch-showcase/launch-showcase.types';
import { toast } from '$lib/ui/sonner';

export type LaunchShowcaseAdminQueueRowViewModel = {
	id: string;
	slug: string;
	status: LaunchShowcaseEntryStatus;
	launchSku: LaunchShowcaseSku;
	organizationId: string;
	productProfileId: string;
	productName: string | null;
	tagline: string | null;
	websiteUrl: string | null;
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
		options?: { submitGateWaived?: boolean }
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