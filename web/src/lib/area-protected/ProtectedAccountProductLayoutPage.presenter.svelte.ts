import type {
	LaunchShowcaseOwnerPresenter,
	LaunchShowcaseWorkspaceEntryViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import { getRootPathAccount } from '$lib/area-protected/getRootPathProtectedArea';
import { route, url } from '$lib/utils/path';

export type ProtectedAccountProductLayoutPageViewModel = {
	loading: boolean;
	workspaceId: string | null;
	listingSlug: string;
	entryRow: LaunchShowcaseWorkspaceEntryViewModel | null;
	entryId: string | undefined;
	entryStatus: LaunchShowcaseWorkspaceEntryViewModel['status'] | undefined;
	productTitle: string;
	accountProductsHref: string;
	showShell: boolean;
	showWorkspacePrompt: boolean;
	showNotFound: boolean;
};

/**
 * Account → product listing layout shell (breadcrumb + tabs).
 */
export class ProtectedAccountProductLayoutPagePresenter {
	layoutPageVm(params: {
		listingSlug: string;
		workspaceId: string | null;
		ownerPresenter: LaunchShowcaseOwnerPresenter;
	}): ProtectedAccountProductLayoutPageViewModel {
		const { listingSlug, workspaceId, ownerPresenter } = params;
		const entryRow =
			ownerPresenter.entries.find((row) => row.slug === listingSlug) ?? null;
		const entryId = entryRow?.id ?? ownerPresenter.overview?.entry.id;
		const entryStatus = entryRow?.status ?? ownerPresenter.overview?.entry.status;
		const productTitle =
			ownerPresenter.overview?.entry.productName ??
			entryRow?.productName ??
			listingSlug;
		const loading = ownerPresenter.loading;
		const showWorkspacePrompt = !workspaceId;
		const showNotFound = Boolean(workspaceId && !entryRow && !loading);
		const showShell = Boolean(workspaceId && (entryRow || loading));

		return {
			loading,
			workspaceId,
			listingSlug,
			entryRow,
			entryId,
			entryStatus,
			productTitle,
			accountProductsHref: url(route(`${getRootPathAccount()}/products`)),
			showShell,
			showWorkspacePrompt,
			showNotFound
		};
	}

	syncListingContext(params: {
		workspaceId: string | null;
		listingSlug: string;
		ownerPresenter: LaunchShowcaseOwnerPresenter;
	}): void {
		const { workspaceId, listingSlug, ownerPresenter } = params;
		if (!workspaceId || !listingSlug) return;
		void ownerPresenter.loadEntries(workspaceId);
		void ownerPresenter.loadOverview(workspaceId, listingSlug);
		void ownerPresenter.loadWorkspaceSettings(workspaceId);
	}
}