import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';
import type { WorkspaceSettingsPresenter } from '$lib/settings/WorkspaceSettings.presenter.svelte';

/**
 * Account → Products (product listings index).
 * Reuses {@link LaunchShowcaseOwnerPresenter} so rows stay in sync with listing detail routes.
 */
export class ProtectedAccountProductsPagePresenter {
	constructor(
		private readonly workspaceSettingsPresenter: WorkspaceSettingsPresenter,
		readonly launchShowcaseOwnerPresenter: LaunchShowcaseOwnerPresenter
	) {}

	get organizationId(): string | null {
		return this.workspaceSettingsPresenter.currentWorkspaceId;
	}

	get entriesVm(): LaunchShowcaseWorkspaceEntryViewModel[] {
		return this.launchShowcaseOwnerPresenter.entries;
	}

	get loading(): boolean {
		return this.launchShowcaseOwnerPresenter.loading;
	}

	/** Run from a route `$effect` when workspace context may change. */
	syncWorkspaceEntries(): void {
		const orgId = this.organizationId;
		if (!orgId) {
			this.launchShowcaseOwnerPresenter.clearWorkspaceEntries();
			return;
		}
		void this.launchShowcaseOwnerPresenter.loadEntries(orgId);
	}
}