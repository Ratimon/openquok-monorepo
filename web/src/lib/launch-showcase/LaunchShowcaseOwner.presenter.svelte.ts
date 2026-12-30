import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseEntryStatus,
	LaunchShowcasePlatformFilter,
	LaunchShowcaseSku
} from '$lib/launch-showcase/launch-showcase.types';

export type LaunchShowcaseWorkspaceEntryViewModel = {
	id: string;
	slug: string;
	status: LaunchShowcaseEntryStatus;
	/** Entitled tier (checkout / grant). */
	launchSku: LaunchShowcaseSku;
	/** Maker-selected launch plan. */
	targetLaunchSku: LaunchShowcaseSku;
	productProfileId: string;
	productName: string | null;
	approvedAt: string | null;
	/** Submit wizard lead post URL stored on the listing row (survives billing checkout). */
	draftLeadPostUrl?: string | null;
	draftIntegrationId?: string | null;
	/** Admin review feedback when `status` is `rejected`. */
	lastRejectionReason?: string | null;
	weeklyNewListingsUsed: number;
	weeklyNewListingsLimit: number | null;
};

export type LaunchShowcaseImportPostResultViewModel = {
	showcasePostId: string;
	postGroupId: string;
};

export type LaunchShowcaseOwnedPostPreviewViewModel = {
	platform: LaunchShowcasePlatformFilter;
	title: string | null;
	caption: string;
	postUrl: string;
	mediaKind: 'video' | 'text' | 'image';
	previewImageUrl: string | null;
	previewImageSourceUrl: string | null;
};

export type LaunchShowcaseWorkspaceSettingsViewModel = {
	defaultImportProductProfileId: string | null;
	creditBalance: number;
	bundledLaunchSku: 'standard' | 'premium' | null;
	bundledLaunchGrantConsumed: boolean;
	primaryListingSlug: string | null;
	primaryLaunchSku: LaunchShowcaseSku | null;
	freeLaunchAvailable: boolean;
	freeLaunchListingSlug: string | null;
	weeklyNewListingsUsed: number;
	weeklyNewListingsLimit: number | null;
	onChartPostGroups: number;
	websiteDofollow: boolean;
	nextQualifyingNoteBy: string | null;
	chartAutoListIncluded: boolean;
	schedulerTrialBlocksLaunch: boolean;
};

export type LaunchShowcaseEntryPreviewShareStatusViewModel = {
	enabled: boolean;
	previewPath: string | null;
};

export type LaunchShowcaseEntryPreviewShareRotateResultViewModel =
	LaunchShowcaseEntryPreviewShareStatusViewModel & {
		token: string;
		rotatedAt: string;
	};

export type LaunchShowcaseOwnerOverviewViewModel = {
	entry: {
		id: string;
		slug: string;
		status: LaunchShowcaseEntryStatus;
		launchSku: LaunchShowcaseSku;
		targetLaunchSku: LaunchShowcaseSku;
		productProfileId: string;
		productName: string | null;
		approvedAt: string | null;
		websiteFollow: boolean;
	};
	weeklyNewListingsUsed: number;
	weeklyNewListingsLimit: number | null;
	onChartPostGroups: number;
	totalPostGroups: number;
	changelog: string | null;
};

export type LaunchShowcaseCreatorTopPostViewModel = {
	id: string;
	listingSlug: string;
	productName: string;
	platform: LaunchShowcasePlatformFilter;
	title: string | null;
	caption: string | null;
	postUrl: string;
	viewCount: number;
	publishedAt: string;
	onChart: boolean;
	websiteFollow: boolean;
};

export type LaunchShowcaseCreatorHelpfulNoteViewModel = {
	id: string;
	body: string;
	createdAt: string;
	score: number;
	ratingCount: number;
	listingSlug: string;
	productName: string;
	postTitle: string | null;
};
import { messageFromApiError } from '$lib/core/HttpGateway';
import { toast } from '$lib/ui/sonner';

const PREVIEW_URL_SESSION_PREFIX = 'launch_showcase_preview_url:';

function previewUrlSessionKey(entryId: string): string {
	return `${PREVIEW_URL_SESSION_PREFIX}${entryId}`;
}

function readPreviewUrlFromSession(entryId: string): string | null {
	if (typeof sessionStorage === 'undefined') return null;
	try {
		const value = sessionStorage.getItem(previewUrlSessionKey(entryId))?.trim();
		return value || null;
	} catch {
		return null;
	}
}

function writePreviewUrlToSession(entryId: string, url: string): void {
	if (typeof sessionStorage === 'undefined') return;
	try {
		sessionStorage.setItem(previewUrlSessionKey(entryId), url);
	} catch {
		/* ignore */
	}
}

function clearPreviewUrlSession(entryId: string): void {
	if (typeof sessionStorage === 'undefined') return;
	try {
		sessionStorage.removeItem(previewUrlSessionKey(entryId));
	} catch {
		/* ignore */
	}
}

export class LaunchShowcaseOwnerPresenter {
	loading = $state(false);
	entries = $state<LaunchShowcaseWorkspaceEntryViewModel[]>([]);
	overview = $state<LaunchShowcaseOwnerOverviewViewModel | null>(null);
	workspaceSettings = $state<LaunchShowcaseWorkspaceSettingsViewModel | null>(null);

	previewShareLoading = $state(false);
	previewShareBusy = $state(false);
	previewShareEnabled = $state(false);
	/** Full preview URL when create/rotate just returned it (token is not stored server-side). */
	previewShareUrl = $state<string | null>(null);

	importingPost = $state(false);

	constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

	clearWorkspaceEntries(): void {
		this.entries = [];
	}

	clearPreviewShareState(): void {
		this.previewShareLoading = false;
		this.previewShareBusy = false;
		this.previewShareEnabled = false;
		this.previewShareUrl = null;
	}

	async loadEntries(organizationId: string): Promise<void> {
		this.loading = true;
		try {
			this.entries = await this.launchShowcaseRepository.listWorkspaceEntries(organizationId);
		} finally {
			this.loading = false;
		}
	}

	async loadOverview(organizationId: string, listingSlug: string): Promise<void> {
		this.loading = true;
		try {
			this.overview = await this.launchShowcaseRepository.getOwnerOverview(organizationId, listingSlug);
		} finally {
			this.loading = false;
		}
	}

	async loadWorkspaceSettings(organizationId: string): Promise<void> {
		this.workspaceSettings = await this.launchShowcaseRepository.getWorkspaceSettings(organizationId);
	}

	async loadPreviewShareStatus(organizationId: string, entryId: string): Promise<void> {
		this.previewShareLoading = true;
		this.previewShareUrl = readPreviewUrlFromSession(entryId);
		try {
			const status = await this.launchShowcaseRepository.getEntryPreviewShareStatus(
				organizationId,
				entryId
			);
			if (status) {
				this.previewShareEnabled = status.enabled;
				if (!status.enabled) {
					this.previewShareUrl = null;
					clearPreviewUrlSession(entryId);
				}
			}
		} catch (error) {
			this.previewShareEnabled = false;
			this.previewShareUrl = null;
			toast.error(messageFromApiError(error, 'Could not load preview link settings.'));
		} finally {
			this.previewShareLoading = false;
		}
	}

	async createOrRotatePreviewShare(
		organizationId: string,
		entryId: string
	): Promise<boolean> {
		this.previewShareBusy = true;
		try {
			const result = await this.launchShowcaseRepository.createOrRotateEntryPreviewShare(
				organizationId,
				entryId
			);
			if (!result) {
				toast.error('Could not create preview link.');
				return false;
			}
			this.previewShareEnabled = result.enabled;
			this.previewShareUrl = result.previewPath;
			if (result.previewPath) {
				writePreviewUrlToSession(entryId, result.previewPath);
			}
			toast.success('Preview link ready — copy it before you leave this page.');
			return true;
		} catch (error) {
			toast.error(messageFromApiError(error, 'Could not create preview link.'));
			return false;
		} finally {
			this.previewShareBusy = false;
		}
	}

	async disablePreviewShare(organizationId: string, entryId: string): Promise<boolean> {
		this.previewShareBusy = true;
		try {
			const status = await this.launchShowcaseRepository.disableEntryPreviewShare(
				organizationId,
				entryId
			);
			if (!status) {
				toast.error('Could not turn off preview link.');
				return false;
			}
			this.previewShareEnabled = status.enabled;
			this.previewShareUrl = null;
			clearPreviewUrlSession(entryId);
			toast.success('Preview link turned off.');
			return true;
		} catch (error) {
			toast.error(messageFromApiError(error, 'Could not turn off preview link.'));
			return false;
		} finally {
			this.previewShareBusy = false;
		}
	}

	async importPostToWorkspaceEntry(params: {
		organizationId: string;
		entryId: string;
		listingSlug: string;
		postUrl: string;
		integrationId: string;
	}): Promise<
		| { ok: true; result: LaunchShowcaseImportPostResultViewModel }
		| { ok: false; message: string }
	> {
		this.importingPost = true;
		try {
			try {
				const result = await this.launchShowcaseRepository.importPostToWorkspaceEntry({
					organizationId: params.organizationId,
					entryId: params.entryId,
					postUrl: params.postUrl,
					integrationId: params.integrationId
				});
				if (!result) {
					return { ok: false, message: 'Could not import this post.' };
				}
				await this.loadOverview(params.organizationId, params.listingSlug);
				return { ok: true, result };
			} catch (error) {
				return {
					ok: false,
					message: messageFromApiError(error, 'Could not import this post.')
				};
			}
		} finally {
			this.importingPost = false;
		}
	}

	async deleteWorkspaceEntry(
		organizationId: string,
		entryId: string
	): Promise<{ ok: true } | { ok: false; error: string }> {
		const result = await this.launchShowcaseRepository.deleteWorkspaceEntry(organizationId, entryId);
		if (result.ok) {
			this.entries = this.entries.filter((e) => e.id !== entryId);
		}
		return result;
	}

	async saveDefaultImportProfile(
		organizationId: string,
		defaultImportProductProfileId: string | null
	): Promise<boolean> {
		const updated = await this.launchShowcaseRepository.updateWorkspaceSettings(organizationId, {
			defaultImportProductProfileId
		});
		if (updated) {
			this.workspaceSettings = updated;
			return true;
		}
		return false;
	}
}