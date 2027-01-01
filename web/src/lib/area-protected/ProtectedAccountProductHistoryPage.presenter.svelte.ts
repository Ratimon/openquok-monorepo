import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseOwnerOverviewViewModel,
	LaunchShowcaseOwnerPresenter
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type {
	LaunchShowcaseProductPageViewModel,
	LaunchShowcaseProductPostViewModel
} from '$lib/launch-showcase/launch-showcase.types';
import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected/getRootPathProtectedArea';
import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';
import { route, url } from '$lib/utils/path';

export type DeleteListedPostModalDataViewModel = {
	organizationId: string;
	entryId: string;
	showcasePostId: string;
	platformLabel: string;
};

export type ProtectedAccountProductHistoryPageViewModel = {
	listingSlug: string;
	addPostHref: string | null;
	canAddPost: boolean;
	entryId: string;
};

/**
 * Account → product listing → Post history.
 */
export class ProtectedAccountProductHistoryPagePresenter {
	productVm = $state<LaunchShowcaseProductPageViewModel | null>(null);
	loading = $state(false);

	constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

	historyHeaderVm(params: {
		listingSlug: string;
		overview: LaunchShowcaseOwnerOverviewViewModel | null;
		productVm: LaunchShowcaseProductPageViewModel | null;
		overviewEntryId: string | undefined;
	}): ProtectedAccountProductHistoryPageViewModel {
		const { listingSlug, overview, productVm, overviewEntryId } = params;
		const addPostHref = listingSlug
			? url(route(`${getRootPathAccount()}/${getRootPathProducts()}/${listingSlug}/add-post`))
			: null;
		const canAddPost = overview
			? isLaunchShowcaseEntryAcceptingPosts(overview.entry.status)
			: false;
		const entryId = productVm?.entryId ?? overviewEntryId ?? '';

		return {
			listingSlug,
			addPostHref,
			canAddPost,
			entryId
		};
	}

	async loadHistory(params: {
		listingSlug: string;
		workspaceId: string | null;
	}): Promise<void> {
		const { listingSlug, workspaceId } = params;
		if (!listingSlug || !workspaceId) {
			this.productVm = null;
			return;
		}
		this.loading = true;
		try {
			this.productVm = await this.launchShowcaseRepository.getProductBySlug(listingSlug, {
				organizationId: workspaceId
			});
		} finally {
			this.loading = false;
		}
	}

	buildDeleteListedPostModalData(params: {
		post: LaunchShowcaseProductPostViewModel;
		workspaceId: string;
		entryId: string;
	}): DeleteListedPostModalDataViewModel | null {
		const { post, workspaceId, entryId } = params;
		if (!workspaceId || !entryId) return null;
		const platformLabel =
			resolveLaunchShowcaseLeadPostPlatformLabel(post.platform) ?? post.platform;
		return {
			organizationId: workspaceId,
			entryId,
			showcasePostId: post.id,
			platformLabel
		};
	}

	async deleteListedPost(
		data: DeleteListedPostModalDataViewModel
	): Promise<{ success: boolean; message: string }> {
		try {
			const result = await this.launchShowcaseRepository.deleteListedShowcasePost({
				organizationId: data.organizationId,
				entryId: data.entryId,
				showcasePostId: data.showcasePostId
			});
			if (!result.ok) {
				return { success: false, message: result.error };
			}
			return { success: true, message: 'Listed post removed.' };
		} catch {
			return { success: false, message: 'Could not remove listed post. Please try again.' };
		}
	}
}