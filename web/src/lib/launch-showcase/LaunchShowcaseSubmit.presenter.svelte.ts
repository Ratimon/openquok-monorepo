import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseEntryStatus,
	LaunchShowcaseSku,
	LaunchShowcaseSubmitGateVm,
	LaunchShowcaseWorkspaceEntryVm
} from '$lib/launch-showcase/launch-showcase.types';

const EDITABLE_LISTING_STATUSES: readonly LaunchShowcaseEntryStatus[] = [
	'draft',
	'rejected',
	'queued'
];
import { messageFromApiError } from '$lib/core/HttpGateway';
import { toast } from '$lib/ui/sonner';

export type SaveLaunchListingResult =
	| {
			ok: true;
			entry: LaunchShowcaseWorkspaceEntryVm;
			mode: 'draft' | 'queued';
			/** Draft was saved but first-time queue requirements were not met. */
			submitBlockedByGate?: boolean;
	  }
	| { ok: false; message: string; entry?: LaunchShowcaseWorkspaceEntryVm | null };

export class LaunchShowcaseSubmitPresenter {
	loading = $state(false);
	submitting = $state(false);
	listingSlug = $state('');
	launchSku = $state<LaunchShowcaseSku>('free');
	postUrlsText = $state('');
	integrationIds = $state<string[]>([]);
	submitGate = $state<LaunchShowcaseSubmitGateVm | null>(null);
	lastSavedEntry = $state<LaunchShowcaseWorkspaceEntryVm | null>(null);

	constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

	isListingEditableInSubmitFlow(entry: LaunchShowcaseWorkspaceEntryVm): boolean {
		return EDITABLE_LISTING_STATUSES.includes(entry.status);
	}

	applyWorkspaceEntry(entry: LaunchShowcaseWorkspaceEntryVm): void {
		this.listingSlug = entry.slug;
		this.launchSku = entry.launchSku;
		this.lastSavedEntry = entry;
	}

	resetListingDraftFields(): void {
		this.listingSlug = '';
		this.launchSku = 'free';
		this.postUrlsText = '';
		this.integrationIds = [];
		this.lastSavedEntry = null;
	}

	async refreshSubmitGate(organizationId: string, entryId?: string): Promise<void> {
		if (!organizationId.trim()) {
			this.submitGate = null;
			return;
		}
		try {
			this.submitGate = await this.launchShowcaseRepository.getSubmitGate(organizationId, entryId);
		} catch (error) {
			this.submitGate = null;
			toast.error(messageFromApiError(error, 'Could not load chart submission requirements.'));
		}
	}

	async checkSlugAvailability(slug: string, excludeEntryId?: string): Promise<boolean> {
		return this.launchShowcaseRepository.isSlugAvailable(slug, excludeEntryId);
	}

	async saveDraftAndQueue(params: {
		organizationId: string;
		onSaveProfile: (
			payload: AutoLaunchProfileSavePayload,
			uploadMediaForProfile?: (profileId: string) => Promise<
				{ logoUrl?: string | null; galleryUrls?: string[] } | undefined
			>
		) => Promise<string | null>;
		profilePayload: AutoLaunchProfileSavePayload;
		uploadMediaForProfile?: (profileId: string) => Promise<
			{ logoUrl?: string | null; galleryUrls?: string[] } | undefined
		>;
		queueAfterSave?: boolean;
	}): Promise<SaveLaunchListingResult> {
		const slug = this.listingSlug.trim();
		if (!slug) {
			return { ok: false, message: 'Choose a listing slug for your product page.' };
		}
		const available = await this.checkSlugAvailability(slug, this.lastSavedEntry?.id);
		if (!available) {
			return { ok: false, message: 'That listing slug is already taken.' };
		}

		this.submitting = true;
		try {
			const productProfileId = await params.onSaveProfile(
				params.profilePayload,
				params.uploadMediaForProfile
			);
			if (!productProfileId) {
				return { ok: false, message: 'Could not save your business profile.' };
			}

			let entry: LaunchShowcaseWorkspaceEntryVm;
			try {
				const saved = await this.launchShowcaseRepository.upsertWorkspaceEntry({
					organizationId: params.organizationId,
					productProfileId,
					slug,
					launchSku: this.launchSku,
					integrationIds: this.integrationIds,
					postUrls: this.postUrlsText
						.split('\n')
						.map((line) => line.trim())
						.filter(Boolean)
				});
				if (!saved) {
					return { ok: false, message: 'Could not save your launch listing.' };
				}
				entry = saved;
			} catch (error) {
				return {
					ok: false,
					message: messageFromApiError(error, 'Could not save your launch listing.')
				};
			}

			this.lastSavedEntry = entry;
			await this.refreshSubmitGate(params.organizationId, entry.id);

			if (!params.queueAfterSave) {
				return { ok: true, entry, mode: 'draft' };
			}

			if (!this.submitGate?.canQueue) {
				return {
					ok: true,
					entry,
					mode: 'draft',
					submitBlockedByGate: true
				};
			}

			try {
				const queued = await this.launchShowcaseRepository.queueWorkspaceEntry(
					params.organizationId,
					entry.id,
					this.launchSku
				);
				if (!queued) {
					return {
						ok: false,
						message: 'Could not add your listing to the review queue.',
						entry
					};
				}
				this.lastSavedEntry = queued;
				return { ok: true, entry: queued, mode: 'queued' };
			} catch (error) {
				return {
					ok: false,
					message: messageFromApiError(error, 'Could not add your listing to the review queue.'),
					entry
				};
			}
		} finally {
			this.submitting = false;
		}
	}
}