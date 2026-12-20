import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseImportPostResultVm,
	LaunchShowcaseOwnerOverviewVm,
	LaunchShowcaseWorkspaceEntryVm,
	LaunchShowcaseWorkspaceSettingsVm
} from '$lib/launch-showcase/launch-showcase.types';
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
	entries = $state<LaunchShowcaseWorkspaceEntryVm[]>([]);
	overview = $state<LaunchShowcaseOwnerOverviewVm | null>(null);
	workspaceSettings = $state<LaunchShowcaseWorkspaceSettingsVm | null>(null);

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
		| { ok: true; result: LaunchShowcaseImportPostResultVm }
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