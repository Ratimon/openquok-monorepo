import type {
	AutoLaunchProductProfileDto,
	AutoLaunchProductProfileFormValues
} from '$lib/auto-launch/auto-launch.types';
import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';

import { buildProductProfilePublicUrlSectionViewModel } from '$lib/auto-launch/utils/buildProductProfilePublicUrlSectionViewModel';
import type { ProductProfilePublicUrlSectionViewModel } from '$lib/auto-launch/utils/buildProductProfilePublicUrlSectionViewModel';
import { resolveAutoLaunchProfileMediaStorageKey } from '$lib/auto-launch/utils/autoLaunchProfileMediaImages';
import {
	buildProfileDataFormInput,
	emptyProductProfileComposerFormState,
	hydrateComposerFormFromProfile,
	type ProductProfileComposerFormState,
	type ProductProfileComposerTab,
	type ProductProfileComposerValidationViewModel,
	validateProductProfileComposerForm
} from '$lib/auto-launch/utils/productProfileComposerForm';
import { suggestBusinessProfileSlug } from '$lib/auto-launch/utils/suggestBusinessProfileSlug';
import { alignGalleryLabelsToUrlCount } from 'openquok-common';

export type { ProductProfileComposerTab, ProductProfileComposerFormState };

export type ProductProfileComposerListingContextViewModel = {
	publicListingSlug: string | null;
	listingEntryStatus: LaunchShowcaseEntryStatus | null;
	listingEntryId: string | null;
};

export type ProductProfileComposerBuildSubmitResult =
	| { ok: true; values: AutoLaunchProfileSavePayload }
	| { ok: false; reason: 'gallery_upload_empty' };

/** Form + validation state for the product profile composer (account and submit wizard). */
export class ProductProfileComposerPresenter {
	formStateVm = $state<ProductProfileComposerFormState>(emptyProductProfileComposerFormState());
	formFieldErrorsVm = $state<Record<string, string>>({});

	listingContextVm = $state<ProductProfileComposerListingContextViewModel>({
		publicListingSlug: null,
		listingEntryStatus: null,
		listingEntryId: null
	});

	integrationCustomerId = $state<string | null>(null);

	directoryFormSlug = $derived(suggestBusinessProfileSlug(this.formStateVm.name));

	publicUrlSectionVm = $derived.by((): ProductProfilePublicUrlSectionViewModel => {
		return buildProductProfilePublicUrlSectionViewModel({
			publicListingSlug: this.listingContextVm.publicListingSlug,
			directoryFormSlug: this.directoryFormSlug,
			listingEntryStatus: this.listingContextVm.listingEntryStatus,
			listingEntryId: this.listingContextVm.listingEntryId
		});
	});

	fieldErr(key: string): string | undefined {
		return this.formFieldErrorsVm[key];
	}

	fieldInvalid(key: string): boolean {
		return Boolean(this.fieldErr(key));
	}

	setListingContext(options: {
		publicListingSlug?: string | null;
		listingEntryStatus?: LaunchShowcaseEntryStatus | null;
		listingEntryId?: string | null;
	}): void {
		if (options.publicListingSlug !== undefined) {
			this.listingContextVm.publicListingSlug = options.publicListingSlug;
		}
		if (options.listingEntryStatus !== undefined) {
			this.listingContextVm.listingEntryStatus = options.listingEntryStatus;
		}
		if (options.listingEntryId !== undefined) {
			this.listingContextVm.listingEntryId = options.listingEntryId;
		}
	}

	hydrateFromInitial(
		source: Partial<AutoLaunchProductProfileDto> | null,
		options?: { initialTab?: ProductProfileComposerTab | null }
	): void {
		this.formStateVm = hydrateComposerFormFromProfile(source, { initialTab: options?.initialTab });
		this.integrationCustomerId = source?.integrationCustomerId ?? null;
		this.formFieldErrorsVm = {};
	}

	validateForSubmit(): ProductProfileComposerValidationViewModel {
		this.formFieldErrorsVm = {};
		const form = this.formStateVm;
		const profileData = buildProfileDataFormInput(form);
		const result = validateProductProfileComposerForm({
			name: form.name,
			tagline: form.tagline,
			description: form.description,
			websiteUrl: form.websiteUrl,
			logoUrl: form.logoUrl,
			integrationCustomerId: this.integrationCustomerId,
			profileData
		});
		if (result.status === 'invalid') {
			this.formFieldErrorsVm = result.fieldErrors;
			if (result.firstTabWithError) {
				this.formStateVm.activeTab = result.firstTabWithError;
			}
		}
		return result;
	}

	applyMediaUploadResult(media: { logoUrl?: string | null; galleryUrls?: string[] }): void {
		if (media.logoUrl !== undefined) {
			this.formStateVm.logoUrl = media.logoUrl;
		}
		if (media.galleryUrls !== undefined) {
			this.formStateVm.galleryUrls = media.galleryUrls;
		}
	}

	normalizeGalleryStoragePaths(paths: string[]): string[] {
		return paths
			.map((entry) => resolveAutoLaunchProfileMediaStorageKey(entry) ?? entry.trim())
			.filter((entry) => entry.length > 0);
	}

	galleryPathKey(path: string): string {
		return resolveAutoLaunchProfileMediaStorageKey(path) ?? path.trim();
	}

	labelsForNewlyUploadedScreenshots(
		normalizedUrls: string[],
		labelList: string[],
		priorPersisted: string[]
	): string[] {
		const prior = new Set(priorPersisted.map((entry) => this.galleryPathKey(entry)));
		const aligned = alignGalleryLabelsToUrlCount(normalizedUrls, labelList) ?? [];
		const names: string[] = [];
		normalizedUrls.forEach((path, index) => {
			if (prior.has(this.galleryPathKey(path))) return;
			const label = aligned[index]?.trim() || `Screenshot ${index + 1}`;
			names.push(label);
		});
		return names;
	}

	buildSubmitValues(input: {
		validated: AutoLaunchProductProfileFormValues;
		hadPendingGallery: boolean;
	}): ProductProfileComposerBuildSubmitResult {
		const form = this.formStateVm;
		const logoUrlForSave = form.logoUrl
			? resolveAutoLaunchProfileMediaStorageKey(form.logoUrl) ?? form.logoUrl
			: form.logoUrl;
		const normalizedGalleryUrls = this.normalizeGalleryStoragePaths(form.galleryUrls);
		const trimmedLogoLabel = form.logoLabel.trim();

		if (input.hadPendingGallery && normalizedGalleryUrls.length === 0) {
			return { ok: false, reason: 'gallery_upload_empty' };
		}

		const profileDataForSave = {
			...input.validated.profileData,
			gallery_urls: normalizedGalleryUrls,
			gallery_labels: alignGalleryLabelsToUrlCount(normalizedGalleryUrls, form.galleryLabels) ?? [],
			logo_label: logoUrlForSave
				? trimmedLogoLabel.length > 0
					? trimmedLogoLabel
					: null
				: null
		};

		const uploadedScreenshotLabels =
			input.hadPendingGallery && normalizedGalleryUrls.length > 0
				? this.labelsForNewlyUploadedScreenshots(
						normalizedGalleryUrls,
						form.galleryLabels,
						form.persistedGalleryPaths
					)
				: [];

		const values: AutoLaunchProfileSavePayload = {
			name: input.validated.name,
			tagline: input.validated.tagline,
			description: input.validated.description,
			websiteUrl: input.validated.websiteUrl,
			logoUrl: logoUrlForSave,
			profileData: profileDataForSave,
			...(uploadedScreenshotLabels.length > 0
				? { saveToastHints: { uploadedScreenshotLabels } }
				: {}),
			...(input.validated.integrationCustomerId != null
				? { integrationCustomerId: input.validated.integrationCustomerId }
				: this.integrationCustomerId != null
					? { integrationCustomerId: this.integrationCustomerId }
					: {})
		};

		return { ok: true, values };
	}
}