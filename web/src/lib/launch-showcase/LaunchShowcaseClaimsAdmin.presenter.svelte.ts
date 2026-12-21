import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type { LaunchShowcaseAdminCreateClaimFormValues } from '$lib/launch-showcase/launch-showcase.types';
import { toast } from '$lib/ui/sonner';

export type LaunchShowcaseAdminClaimRowViewModel = {
	id: string;
	recipientEmail: string;
	businessName: string;
	tagline: string | null;
	logoUrl: string | null;
	sourceUrl: string | null;
	outreachSentAt: string | null;
	claimedAt: string | null;
	claimedByUserId: string | null;
	createdAt: string;
	expiresAt: string | null;
	isExpired: boolean;
};

export type LaunchShowcaseAdminCreateClaimResultViewModel = {
	claim: LaunchShowcaseAdminClaimRowViewModel;
	outreachToken: string;
};

export type LaunchShowcasePublicClaimPageViewModel = {
	claimId: string;
	businessName: string;
	tagline: string | null;
	logoUrl: string | null;
	sourceUrl: string | null;
	alreadyClaimed: boolean;
	isExpired: boolean;
};

export class LaunchShowcaseClaimsAdminPresenter {
	loading = $state(false);
	rows = $state<LaunchShowcaseAdminClaimRowViewModel[]>([]);
	lastOutreachUrl = $state<string | null>(null);

	constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

	async loadClaims(): Promise<void> {
		this.loading = true;
		try {
			this.rows = await this.launchShowcaseRepository.listAdminClaims();
		} finally {
			this.loading = false;
		}
	}

	async createClaim(
		form: LaunchShowcaseAdminCreateClaimFormValues,
		buildOutreachUrl: (claimId: string, token: string) => string
	): Promise<boolean> {
		const created = await this.launchShowcaseRepository.createAdminClaim(form);
		if (!created) {
			toast.error('Could not create claim.');
			return false;
		}
		this.rows = [created.claim, ...this.rows];
		this.lastOutreachUrl = buildOutreachUrl(created.claim.id, created.outreachToken);
		toast.success('Claim created. Copy the outreach URL before you leave this page.');
		return true;
	}

	clearLastOutreachUrl(): void {
		this.lastOutreachUrl = null;
	}

	async markSent(claimId: string): Promise<void> {
		const updated = await this.launchShowcaseRepository.markAdminClaimSent(claimId);
		if (!updated) {
			toast.error('Could not mark claim as sent.');
			return;
		}
		this.rows = this.rows.map((row) => (row.id === claimId ? updated : row));
		toast.success('Marked as sent.');
	}
}