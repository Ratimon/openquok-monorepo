import type { ExtensionsHubPresenter } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { ListingViewModel } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';

export class AdminListingExtensionsManagerPagePresenter {
	public allListingsToManageVm: ListingViewModel[] = $state([]);
	public loading = $state(false);

	constructor(private readonly extensionsHubPresenter: ExtensionsHubPresenter) {}

	public async loadAllListings(fetch?: typeof globalThis.fetch): Promise<ListingViewModel[]> {
		this.loading = true;
		try {
			const listings = await this.extensionsHubPresenter.loadAdminListings('extension', fetch);
			this.allListingsToManageVm = listings;
			return this.allListingsToManageVm;
		} finally {
			this.loading = false;
		}
	}

	public removeListing(listingId: string): void {
		this.allListingsToManageVm = this.allListingsToManageVm.filter((l) => l.id !== listingId);
	}
}
