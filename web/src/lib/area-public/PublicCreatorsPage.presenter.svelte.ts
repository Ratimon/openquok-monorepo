import type {
	ExtensionCardViewModel,
	ExtensionsHubPresenter,
	ListingCreatorViewModel,
	StackCardViewModel
} from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { ListingRepository } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';

export class PublicCreatorsPagePresenter {
	constructor(
		private readonly extensionsHubPresenter: ExtensionsHubPresenter,
		private readonly extensionsHubRepository: ListingRepository
	) {}

	async loadCreatorsHubStateless(params: {
		fetch?: typeof globalThis.fetch;
	}): Promise<{ creators: ListingCreatorViewModel[] }> {
		const creators = await this.extensionsHubRepository.getListingCreators(params.fetch);
		return {
			creators: creators.map((creator) => this.extensionsHubPresenter.toListingCreatorVm(creator))
		};
	}
}

export class PublicCreatorByUsernamePagePresenter {
	constructor(
		private readonly extensionsHubPresenter: ExtensionsHubPresenter,
		private readonly extensionsHubRepository: ListingRepository
	) {}

	async loadCreatorByUsernameStateless(params: {
		username: string;
		fetch?: typeof globalThis.fetch;
	}): Promise<{
		creator: ListingCreatorViewModel | null;
		buildingBlocks: ExtensionCardViewModel[];
		playbooks: StackCardViewModel[];
	}> {
		const username = params.username.trim();
		if (!username) {
			return { creator: null, buildingBlocks: [], playbooks: [] };
		}

		const [creators, listings] = await Promise.all([
			this.extensionsHubRepository.getListingCreators(params.fetch),
			this.extensionsHubRepository.getCreatorListings(username, params.fetch)
		]);

		const creatorRow = creators.find((row) => row.username === username) ?? null;
		if (!creatorRow) {
			return { creator: null, buildingBlocks: [], playbooks: [] };
		}

		const buildingBlocks: ExtensionCardViewModel[] = [];
		const playbooks: StackCardViewModel[] = [];

		for (const listing of listings) {
			if (listing.listingKind === 'stack') {
				playbooks.push(this.extensionsHubPresenter.toStackCardVmStateless(listing));
			} else {
				buildingBlocks.push(this.extensionsHubPresenter.toExtensionCardVmStateless(listing));
			}
		}

		return {
			creator: this.extensionsHubPresenter.toListingCreatorVm(creatorRow),
			buildingBlocks,
			playbooks
		};
	}
}
