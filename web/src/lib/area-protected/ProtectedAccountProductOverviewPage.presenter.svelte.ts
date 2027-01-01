import type {
	LaunchShowcaseOwnerOverviewViewModel,
	LaunchShowcaseOwnerPresenter,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected/getRootPathProtectedArea';
import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';
import {
	accountLaunchCheckoutHref,
	isLaunchListingResumable,
	listingNeedsLaunchCheckout,
	submitWizardResumeSearchParams
} from '$lib/launch-showcase/utils/product/accountProductsLaunchActions';
import { route, url } from '$lib/utils/path';

export type ProtectedAccountProductDraftResumeCardViewModel = {
	continueHref: string;
	checkoutHref: string | null;
};

export type ProtectedAccountProductOverviewPageViewModel = {
	loading: boolean;
	overview: LaunchShowcaseOwnerOverviewViewModel | null;
	canAddPost: boolean;
	addPostHref: string | null;
	submitNewHref: string;
	draftResumeCard: ProtectedAccountProductDraftResumeCardViewModel | null;
};

/**
 * Account → product listing → Overview tab.
 */
export class ProtectedAccountProductOverviewPagePresenter {
	constructor(private readonly launchShowcaseOwnerPresenter: LaunchShowcaseOwnerPresenter) {}

	overviewPageVm(
		workspaceLaunchSettings: LaunchShowcaseWorkspaceSettingsViewModel | null
	): ProtectedAccountProductOverviewPageViewModel {
		const overview = this.launchShowcaseOwnerPresenter.overview;
		const loading = this.launchShowcaseOwnerPresenter.loading;
		const addPostHref = overview
			? url(route(`${getRootPathAccount()}/${getRootPathProducts()}/${overview.entry.slug}/add-post`))
			: null;
		const canAddPost = overview
			? isLaunchShowcaseEntryAcceptingPosts(overview.entry.status)
			: false;
		const submitNewHref = url(route(`${getRootPathPublicSubmit()}/new`));

		let draftResumeCard: ProtectedAccountProductDraftResumeCardViewModel | null = null;
		if (overview && isLaunchListingResumable(overview.entry.status)) {
			const continueHref = url(
				route(
					`${getRootPathPublicSubmit()}/new?${submitWizardResumeSearchParams({ entryId: overview.entry.id })}`
				)
			);
			const checkoutHref = listingNeedsLaunchCheckout(overview.entry, workspaceLaunchSettings)
				? url(accountLaunchCheckoutHref(overview.entry.id))
				: null;
			draftResumeCard = { continueHref, checkoutHref };
		}

		return {
			loading,
			overview,
			canAddPost,
			addPostHref,
			submitNewHref,
			draftResumeCard
		};
	}
}