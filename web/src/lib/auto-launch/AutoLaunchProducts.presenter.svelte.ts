import type { AutoLaunchRepository } from '$lib/auto-launch/AutoLaunch.repository';
import type {
	AutoLaunchDestinationDto,
	AutoLaunchProductProfileDto,
	AutoLaunchSubmissionDto,
	BusinessProfileDataFormValues
} from '$lib/auto-launch/auto-launch.types';
import { groupDirectoryLaunchSiteSummaryRows } from '$lib/auto-launch/groupDirectoryLaunchSiteSummaryRows';
import {
	buildProfileLaunchCardVm,
	destinationsToReadinessInputs,
	type BusinessProfileLaunchCardVm
} from '$lib/auto-launch/utils/buildProfileLaunchCardVm';
import type { DirectoryLaunchSiteSummaryRow } from '$lib/auto-launch/groupDirectoryLaunchSiteSummaryRows';
import { requestDirectoryLaunchProfileRefresh } from '$lib/auto-launch/browser-extension/directoryLaunchHandoff';
import { resolveAutoLaunchProfileMediaStorageKey } from '$lib/auto-launch/utils/autoLaunchProfileMediaImages';
import { apiErrorHttpStatus } from '$lib/core/HttpGateway';
import type { WorkspaceSettingsPresenter } from '$lib/settings/WorkspaceSettings.presenter.svelte';
export type AutoLaunchProductsComposerTab = 'general' | 'discovery';

export type AutoLaunchProfileSavePayload = {
	name: string;
	tagline: string | null;
	description: string | null;
	websiteUrl: string | null;
	logoUrl: string | null;
	profileData: BusinessProfileDataFormValues;
	integrationCustomerId?: string | null;
	/** Client-only; not sent to the API — drives success toast after save. */
	saveToastHints?: {
		uploadedScreenshotLabels?: string[];
	};
};

export type AutoLaunchProfileMediaPatch = {
	logoUrl?: string | null;
	galleryUrls?: string[];
	uploadFailed?: boolean;
};

export type AutoLaunchProfileMutationResultViewModel =
	| {
			ok: true;
			created: boolean;
			profileId: string;
			shouldRefreshChannelGroups: boolean;
			successToast?: string;
	  }
	| { ok: false; error: string };

export type DirectoryProfileVariantRowViewModel = {
	profile: AutoLaunchProductProfileDto;
	driftWarning: string | null;
};

export type AutoLaunchProductLaunchCardRowViewModel = {
	profileId: string;
	mainProfile: AutoLaunchProductProfileDto;
	cardVm: BusinessProfileLaunchCardVm;
	directorySiteRows: DirectoryLaunchSiteSummaryRow[];
	submissionsByDestinationId: Map<string, AutoLaunchSubmissionDto>;
	directoryVariants: DirectoryProfileVariantRowViewModel[];
	variantProfileIdsBySiteKey: Map<string, string>;
};

/** Products tab: workspace profiles, launch progress, and composer state for directory launches. */
export class AutoLaunchProductsPresenter {
	profilesVm = $state<AutoLaunchProductProfileDto[]>([]);
	loading = $state(false);
	publishedDestinationsVm = $state<AutoLaunchDestinationDto[]>([]);
	submissionsByProfileIdVm = $state<Record<string, AutoLaunchSubmissionDto[]>>({});

	composerOpen = $state(false);
	composerSubmitting = $state(false);
	editingProfileId = $state<string | null>(null);
	composerInitialTab = $state<AutoLaunchProductsComposerTab | null>(null);

	constructor(
		private readonly autoLaunchRepository: AutoLaunchRepository,
		private readonly workspaceSettingsPresenter: WorkspaceSettingsPresenter
	) {}

	get organizationId(): string {
		return this.workspaceSettingsPresenter.currentWorkspaceId ?? '';
	}

	editingProfileVm = $derived.by((): AutoLaunchProductProfileDto | null => {
		if (!this.editingProfileId) return null;
		return this.profilesVm.find((profile) => profile.id === this.editingProfileId) ?? null;
	});

	profileLaunchCardRowsVm = $derived.by((): AutoLaunchProductLaunchCardRowViewModel[] => {
		const readinessDestinations = destinationsToReadinessInputs(this.publishedDestinationsVm);
		const variantsByParentId = new Map<string, AutoLaunchProductProfileDto[]>();
		for (const profile of this.profilesVm) {
			if (profile.profileKind !== 'directory_variant' || !profile.parentProfileId) continue;
			const bucket = variantsByParentId.get(profile.parentProfileId) ?? [];
			bucket.push(profile);
			variantsByParentId.set(profile.parentProfileId, bucket);
		}

		const mainProfiles = this.profilesVm.filter((profile) => profile.profileKind === 'main');

		return mainProfiles.map((profile) => {
			const variants = variantsByParentId.get(profile.id) ?? [];
			const profileSubmissions = [
				...(this.submissionsByProfileIdVm[profile.id] ?? []),
				...variants.flatMap((variant) => this.submissionsByProfileIdVm[variant.id] ?? [])
			];
			const cardVm = buildProfileLaunchCardVm({
				profile,
				destinations: readinessDestinations,
				submissions: profileSubmissions
			});
			const submissionsByDestinationId = new Map(
				profileSubmissions.map((submission) => [submission.destinationId, submission])
			);
			const variantProfileIdsBySiteKey = new Map<string, string>();
			const directoryVariants: DirectoryProfileVariantRowViewModel[] = variants
				.filter((variant) => variant.directorySiteKey)
				.map((variant) => {
					variantProfileIdsBySiteKey.set(variant.directorySiteKey!, variant.id);
					const mainUpdated = Date.parse(profile.updatedAt);
					const variantUpdated = Date.parse(variant.updatedAt);
					const similarity = variant.similarityToMainPercent;
					const driftWarning =
						Number.isFinite(mainUpdated) &&
						Number.isFinite(variantUpdated) &&
						mainUpdated > variantUpdated &&
						similarity != null &&
						similarity < 100
							? 'Main profile changed — review this tailored copy.'
							: null;
					return { profile: variant, driftWarning };
				});
			return {
				profileId: profile.id,
				mainProfile: profile,
				cardVm,
				directorySiteRows: groupDirectoryLaunchSiteSummaryRows(cardVm.summary.destinations),
				submissionsByDestinationId,
				directoryVariants,
				variantProfileIdsBySiteKey
			};
		});
	});

	async loadProfiles(): Promise<void> {
		const organizationId = this.organizationId;
		if (!organizationId) {
			this.profilesVm = [];
			return;
		}
		this.loading = true;
		try {
			this.profilesVm = await this.autoLaunchRepository.listProfiles(organizationId);
		} finally {
			this.loading = false;
		}
	}

	async loadLaunchProgress(): Promise<void> {
		const organizationId = this.organizationId;
		if (!organizationId) {
			this.publishedDestinationsVm = [];
			this.submissionsByProfileIdVm = {};
			return;
		}
		const profiles = this.profilesVm;
		const [destinations, ...submissionLists] = await Promise.all([
			this.autoLaunchRepository.listDestinations(),
			...profiles.map((profile) =>
				this.autoLaunchRepository.listSubmissions(organizationId, { productProfileId: profile.id })
			)
		]);
		this.publishedDestinationsVm = destinations;
		const byProfile: Record<string, AutoLaunchSubmissionDto[]> = {};
		profiles.forEach((profile, index) => {
			byProfile[profile.id] = submissionLists[index] ?? [];
		});
		this.submissionsByProfileIdVm = byProfile;
	}

	/** Directory launch submissions are paid-plan only; Launchpad profile saves must not fail when this is gated. */
	private async loadLaunchProgressWhenEntitled(): Promise<void> {
		try {
			await this.loadLaunchProgress();
		} catch (error) {
			if (apiErrorHttpStatus(error) === 402) {
				this.publishedDestinationsVm = [];
				this.submissionsByProfileIdVm = {};
				return;
			}
			throw error;
		}
	}

	private async refreshProfilesAfterSave(saved?: AutoLaunchProductProfileDto): Promise<void> {
		if (saved) {
			this.upsertProfileInList(saved);
		}
		await this.loadProfiles();
		await this.loadLaunchProgressWhenEntitled();
	}

	async loadProductsTab(): Promise<void> {
		await this.loadProfiles();
		await this.loadLaunchProgressWhenEntitled();
	}

	/** After listing-details save or manual complete — updates grid/cards without a full tab reload. */
	applySubmission(submission: AutoLaunchSubmissionDto): void {
		const profileId = submission.productProfileId;
		if (!profileId) return;
		const current = this.submissionsByProfileIdVm[profileId] ?? [];
		const index = current.findIndex(
			(row) => row.id === submission.id || row.destinationId === submission.destinationId
		);
		const nextList =
			index >= 0
				? current.map((row, i) => (i === index ? submission : row))
				: [...current, submission];
		this.submissionsByProfileIdVm = {
			...this.submissionsByProfileIdVm,
			[profileId]: nextList
		};
	}

	/** After removing a completed directory opportunity — drops submission from card/grid VMs. */
	removeSubmission(productProfileId: string, submissionId: string): void {
		const current = this.submissionsByProfileIdVm[productProfileId] ?? [];
		const nextList = current.filter((row) => row.id !== submissionId);
		this.submissionsByProfileIdVm = {
			...this.submissionsByProfileIdVm,
			[productProfileId]: nextList
		};
	}

	openCreateComposer(): void {
		this.editingProfileId = null;
		this.composerInitialTab = null;
		this.composerOpen = true;
	}

	openEditComposer(profileId: string, tab?: AutoLaunchProductsComposerTab): void {
		this.editingProfileId = profileId;
		this.composerInitialTab = tab ?? null;
		this.composerOpen = true;
	}

	/** Load profile into the composer without opening the dialog (embedded / inline pages). */
	selectProfileForEditing(profileId: string, tab?: AutoLaunchProductsComposerTab): void {
		this.editingProfileId = profileId;
		this.composerInitialTab = tab ?? null;
	}

	closeComposer(): void {
		this.editingProfileId = null;
		this.composerInitialTab = null;
	}

	syncComposerFromUrl(editId: string | null, tabParam: string | null): void {
		if (!editId || !this.profilesVm.some((profile) => profile.id === editId)) return;
		this.editingProfileId = editId;
		this.composerInitialTab =
			tabParam === 'discovery' || tabParam === 'general' ? tabParam : null;
		this.composerOpen = true;
	}

	private normalizeGalleryStoragePaths(paths: string[]): string[] {
		return paths
			.map((entry) => resolveAutoLaunchProfileMediaStorageKey(entry) ?? entry.trim())
			.filter((entry) => entry.length > 0);
	}

	private screenshotUploadSuccessToast(labels: string[] | undefined): string | undefined {
		const names = (labels ?? []).map((entry) => entry.trim()).filter((entry) => entry.length > 0);
		if (!names.length) return undefined;
		const list = names.join(', ');
		return `${list} screenshot${names.length === 1 ? '' : 's'} uploaded`;
	}

	private resolveSaveSuccessToast(
		values: AutoLaunchProfileSavePayload,
		created: boolean
	): string | undefined {
		const screenshotToast = this.screenshotUploadSuccessToast(
			values.saveToastHints?.uploadedScreenshotLabels
		);
		if (screenshotToast) return screenshotToast;
		return created ? 'Business profile created.' : 'Business profile updated.';
	}

	/** PATCH: omit `integrationCustomerId` when unset — do not send JSON `null` (reads as unlink). */
	private buildProfileUpdatePayload(values: AutoLaunchProfileSavePayload) {
		const { integrationCustomerId, saveToastHints: _saveToastHints, ...rest } = values;
		return {
			...rest,
			...(integrationCustomerId != null ? { integrationCustomerId } : {})
		};
	}

	private buildProfileCreatePayload(
		organizationId: string,
		values: AutoLaunchProfileSavePayload
	) {
		const { saveToastHints: _saveToastHints, integrationCustomerId, ...rest } = values;
		return {
			organizationId,
			...rest,
			integrationCustomerId: integrationCustomerId ?? null
		};
	}

	withUploadedMedia(
		values: AutoLaunchProfileSavePayload,
		media: AutoLaunchProfileMediaPatch
	): AutoLaunchProfileSavePayload {
		const galleryFromUpload =
			media.galleryUrls !== undefined
				? this.normalizeGalleryStoragePaths(media.galleryUrls)
				: undefined;
		return {
			...values,
			logoUrl: media.logoUrl !== undefined ? media.logoUrl : values.logoUrl,
			profileData: {
				...values.profileData,
				gallery_urls: galleryFromUpload ?? values.profileData.gallery_urls
			}
		};
	}

	async saveProfile(
		values: AutoLaunchProfileSavePayload,
		uploadMediaForProfile?: (profileId: string) => Promise<AutoLaunchProfileMediaPatch | undefined>
	): Promise<AutoLaunchProfileMutationResultViewModel> {
		const organizationId = this.organizationId;
		if (!organizationId) {
			return { ok: false, error: 'Select a workspace first.' };
		}

		this.composerSubmitting = true;
		try {
			if (this.editingProfileId) {
				let payload = values;
				if (uploadMediaForProfile) {
					const media = await uploadMediaForProfile(this.editingProfileId);
					if (media?.uploadFailed) {
						return {
							ok: false,
							error: 'Media upload failed. Check image size (max 4 MB) and try again.'
						};
					}
					if (media?.logoUrl !== undefined || media?.galleryUrls !== undefined) {
						payload = this.withUploadedMedia(values, media);
					}
				}
				const resultPm = await this.autoLaunchRepository.updateProfile(
					this.editingProfileId,
					this.buildProfileUpdatePayload(payload)
				);
				if (!resultPm.ok) {
					return { ok: false, error: resultPm.error };
				}
				const keepEditingId = this.editingProfileId;
				if (this.composerOpen) {
					this.composerOpen = false;
					this.closeComposer();
				} else if (keepEditingId) {
					this.editingProfileId = keepEditingId;
				}
				await this.refreshProfilesAfterSave(resultPm.profile);
				void requestDirectoryLaunchProfileRefresh();
				return {
					ok: true,
					created: false,
					profileId: keepEditingId,
					shouldRefreshChannelGroups: true,
					successToast: this.resolveSaveSuccessToast(payload, false)
				};
			}

			const resultPm = await this.autoLaunchRepository.createProfile(
				this.buildProfileCreatePayload(organizationId, values)
			);
			if (!resultPm.ok) {
				return { ok: false, error: resultPm.error };
			}
			const newId = resultPm.profile.id;
			const media = uploadMediaForProfile ? await uploadMediaForProfile(newId) : undefined;
			if (media?.uploadFailed) {
				return {
					ok: false,
					error: 'Profile created, but media upload failed. Edit the profile and save again.'
				};
			}
			let savedProfile = resultPm.profile;
			const hasMediaPatch =
				media &&
				(media.logoUrl !== undefined || media.galleryUrls !== undefined);
			if (hasMediaPatch) {
				const patch = this.withUploadedMedia(values, media);
				const patchPm = await this.autoLaunchRepository.updateProfile(
					newId,
					this.buildProfileUpdatePayload(patch)
				);
				if (!patchPm.ok) {
					return { ok: false, error: patchPm.error };
				}
				savedProfile = patchPm.profile;
			}
			this.composerOpen = false;
			this.closeComposer();
			await this.refreshProfilesAfterSave(savedProfile);
			return {
				ok: true,
				created: true,
				profileId: newId,
				shouldRefreshChannelGroups: true,
				successToast: this.resolveSaveSuccessToast(values, true)
			};
		} finally {
			this.composerSubmitting = false;
		}
	}

	async createDirectoryVariantForSite(
		mainProfileId: string,
		directorySiteKey: string
	): Promise<{ ok: true; profileId: string } | { ok: false; error: string }> {
		const resultPm = await this.autoLaunchRepository.createDirectoryVariant(mainProfileId, {
			directorySiteKey
		});
		if (!resultPm.ok) {
			return resultPm;
		}
		await this.loadProductsTab();
		return { ok: true, profileId: resultPm.profile.id };
	}

	upsertProfileInList(profile: AutoLaunchProductProfileDto): void {
		const index = this.profilesVm.findIndex((row) => row.id === profile.id);
		if (index >= 0) {
			this.profilesVm = this.profilesVm.map((row, i) => (i === index ? profile : row));
		} else {
			this.profilesVm = [...this.profilesVm, profile];
		}
	}

	async deleteProfile(profileId: string): Promise<AutoLaunchProfileMutationResultViewModel> {
		const resultPm = await this.autoLaunchRepository.deleteProfile(profileId);
		if (!resultPm.ok) {
			return { ok: false, error: resultPm.error ?? 'Could not delete profile.' };
		}
		if (this.editingProfileId === profileId) {
			this.composerOpen = false;
			this.closeComposer();
		}
		await this.loadProductsTab();
		return { ok: true, created: false, profileId, shouldRefreshChannelGroups: false };
	}
}
