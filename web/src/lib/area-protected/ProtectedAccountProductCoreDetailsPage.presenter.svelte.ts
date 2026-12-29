import type {
	AutoLaunchProductsPresenter,
	AutoLaunchProfileMediaPatch,
	AutoLaunchProfileMutationResultViewModel,
	AutoLaunchProfileSavePayload
} from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
import type { AutoLaunchProductProfileDto } from '$lib/auto-launch/auto-launch.types';
import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';
import type { WorkspaceSettingsPresenter } from '$lib/settings/WorkspaceSettings.presenter.svelte';

export type CoreDetailsListingContextViewModel = {
	profileId: string | null;
	publicListingSlug: string;
	listingEntryStatus: LaunchShowcaseEntryStatus | null;
	listingEntryId: string | null;
	workspaceId: string | null;
};

/**
 * Account → product listing → Core details tab.
 * Coordinates auto-launch profile editing with launch showcase owner overview.
 */
export class ProtectedAccountProductCoreDetailsPagePresenter {
	constructor(
		private readonly autoLaunchProductsPresenter: AutoLaunchProductsPresenter,
		private readonly launchShowcaseOwnerPresenter: LaunchShowcaseOwnerPresenter,
		private readonly workspaceSettingsPresenter: WorkspaceSettingsPresenter
	) {}

	get coreDetailsListingContextVm(): CoreDetailsListingContextViewModel {
		const overview = this.launchShowcaseOwnerPresenter.overview;
		return {
			profileId: overview?.entry.productProfileId ?? null,
			publicListingSlug: overview?.entry.slug ?? '',
			listingEntryStatus: overview?.entry.status ?? null,
			listingEntryId: overview?.entry.id ?? null,
			workspaceId: this.workspaceSettingsPresenter.currentWorkspaceId
		};
	}

	get editingProfileVm(): AutoLaunchProductProfileDto | null {
		return this.autoLaunchProductsPresenter.editingProfileVm;
	}

	get submitting(): boolean {
		return this.autoLaunchProductsPresenter.composerSubmitting;
	}

	/** Run from route `onMount` (or equivalent) to hydrate workspace profiles. */
	syncProfilesLoad(): void {
		void this.autoLaunchProductsPresenter.loadProfiles();
	}

	/** Run from a route `$effect` when {@link coreDetailsListingContextVm.profileId} is set. */
	syncEditingProfile(profileId: string | null): void {
		if (!profileId) return;
		this.autoLaunchProductsPresenter.selectProfileForEditing(profileId, 'general');
	}

	async saveCoreDetails(
		values: AutoLaunchProfileSavePayload,
		uploadMediaForProfile?: (profileId: string) => Promise<AutoLaunchProfileMediaPatch | undefined>
	): Promise<AutoLaunchProfileMutationResultViewModel> {
		const resultVm = await this.autoLaunchProductsPresenter.saveProfile(
			values,
			uploadMediaForProfile
		);
		if (resultVm.ok) {
			const { workspaceId, publicListingSlug } = this.coreDetailsListingContextVm;
			if (workspaceId && publicListingSlug) {
				void this.launchShowcaseOwnerPresenter.loadOverview(workspaceId, publicListingSlug);
			}
		}
		return resultVm;
	}
}