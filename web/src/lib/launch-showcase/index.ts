import { httpGateway } from '$lib/core/index';
import { launchShowcaseConfig } from '$lib/launch-showcase/constants/config';
import { LaunchShowcaseAdminPresenter } from '$lib/launch-showcase/LaunchShowcaseAdmin.presenter.svelte';
import { LaunchShowcaseCommunityPresenter } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import { LaunchShowcaseSubmitPresenter } from '$lib/launch-showcase/LaunchShowcaseSubmit.presenter.svelte';
import { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import { LaunchShowcaseClaimsAdminPresenter } from '$lib/launch-showcase/LaunchShowcaseClaimsAdmin.presenter.svelte';

export const launchShowcaseRepository = new LaunchShowcaseRepository(
	httpGateway,
	launchShowcaseConfig
);

export const launchShowcaseSubmitPresenter = new LaunchShowcaseSubmitPresenter(launchShowcaseRepository);
export const launchShowcaseAdminPresenter = new LaunchShowcaseAdminPresenter(launchShowcaseRepository);
export const launchShowcaseClaimsAdminPresenter = new LaunchShowcaseClaimsAdminPresenter(
	launchShowcaseRepository
);
export const launchShowcaseCommunityPresenter = new LaunchShowcaseCommunityPresenter(
	launchShowcaseRepository
);
export const launchShowcaseOwnerPresenter = new LaunchShowcaseOwnerPresenter(launchShowcaseRepository);

export type {
	LaunchShowcaseAdminQueueRowViewModel,
	LaunchShowcaseAdminClaimRowViewModel,
	LaunchShowcasePublicClaimPageViewModel,
	LaunchShowcaseChartRowViewModel,
	LaunchShowcaseChartTab,
	LaunchShowcaseChartViewModel,
	LaunchShowcasePlatformFilter,
	LaunchShowcaseProductPageViewModel,
	LaunchShowcaseSku,
	LaunchShowcaseSubmitGateViewModel,
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel,
	LaunchShowcaseOwnerOverviewViewModel,
	LaunchShowcaseEntryPreviewShareStatusViewModel,
	LaunchShowcaseEntryPreviewShareRotateResultViewModel,
	LaunchShowcaseCreatorTopPostViewModel,
	LaunchShowcaseCreatorHelpfulNoteViewModel,
	SocialChartHubFilters,
	LaunchProductsHubFilters,
	LaunchShowcaseProductCatalogItemViewModel,
	LaunchShowcaseProductTagViewModel
} from '$lib/launch-showcase/launch-showcase.types';

export { LaunchShowcaseAdminPresenter } from '$lib/launch-showcase/LaunchShowcaseAdmin.presenter.svelte';
export { LaunchShowcaseSubmitPresenter } from '$lib/launch-showcase/LaunchShowcaseSubmit.presenter.svelte';
export { launchShowcaseAdminCreateClaimFormSchema } from '$lib/launch-showcase/launch-showcase.types';