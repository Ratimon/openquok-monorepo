import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected/getRootPathProtectedArea';
import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';
import { route, url } from '$lib/utils/path';

export type ProtectedAccountProductAddPostPageViewModel = {
	loading: boolean;
	listingSlug: string;
	overviewMatchesRoute: boolean;
	canAddPost: boolean;
	entryId: string;
	workspaceId: string | null;
	overviewHref: string;
	historyHref: string;
	oauthReturnTo: string;
	productNameLabel: string;
	showAddPostFlow: boolean;
};

/**
 * Account → product listing → List another post.
 */
export class ProtectedAccountProductAddPostPagePresenter {
	addPostPageVm(params: {
		listingSlug: string;
		workspaceId: string | null;
		ownerPresenter: LaunchShowcaseOwnerPresenter;
	}): ProtectedAccountProductAddPostPageViewModel {
		const { listingSlug, workspaceId, ownerPresenter } = params;
		const overview = ownerPresenter.overview;
		const loading = ownerPresenter.loading;
		const overviewMatchesRoute = Boolean(overview && overview.entry.slug === listingSlug);
		const canAddPost = overview
			? isLaunchShowcaseEntryAcceptingPosts(overview.entry.status)
			: false;
		const entryId = overview?.entry.id ?? '';
		const overviewHref = url(
			route(`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}`)
		);
		const historyHref = url(
			route(`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}/history`)
		);
		const oauthReturnTo = route(
			`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}/add-post`
		);
		const showAddPostFlow =
			Boolean(workspaceId && entryId) &&
			overviewMatchesRoute &&
			canAddPost;

		return {
			loading,
			listingSlug,
			overviewMatchesRoute,
			canAddPost,
			entryId,
			workspaceId,
			overviewHref,
			historyHref,
			oauthReturnTo,
			productNameLabel: overview?.entry.productName ?? listingSlug,
			showAddPostFlow
		};
	}
}