import type { AdminListingActivityVm } from '$lib/extensions-hub/extensions-hub.types';
import type { ExtensionsHubPresenter } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';

export class AdminListingActivitiesManagerPagePresenter {
	public activitiesToManageVm: AdminListingActivityVm[] = $state([]);
	public loading = $state(false);

	constructor(private readonly extensionsHubPresenter: ExtensionsHubPresenter) {}

	public async loadActivities(fetch?: typeof globalThis.fetch): Promise<AdminListingActivityVm[]> {
		this.loading = true;
		try {
			const activities = await this.extensionsHubPresenter.loadAdminActivitiesVm({ limit: 100 }, fetch);
			this.activitiesToManageVm = activities;
			return this.activitiesToManageVm;
		} finally {
			this.loading = false;
		}
	}
}
