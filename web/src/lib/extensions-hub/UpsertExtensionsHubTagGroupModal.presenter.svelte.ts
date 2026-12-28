import type {
	ListingRepository,
	ListingTagGroupProgrammerModel
} from '$lib/extensions-hub/ExtensionsHub.repository.svelte';
import type { ListingTagGroupFormSchemaType } from '$lib/extensions-hub/extensions-hub.types';

export function buildListingTagGroupViewModelFromUpsert(params: {
	id: string;
	name: string;
}): ListingTagGroupProgrammerModel {
	return {
		id: params.id,
		name: params.name
	};
}

export class UpsertExtensionsHubTagGroupModalPresenter {
	constructor(private readonly extensionsHubRepository: ListingRepository) {}

	public async createListingTagGroup(
		input: Omit<ListingTagGroupFormSchemaType, 'id'>,
		fetch?: typeof globalThis.fetch
	) {
		return this.extensionsHubRepository.upsertListingTagGroup({ name: input.name }, fetch);
	}

	public async updateListingTagGroup(
		input: ListingTagGroupFormSchemaType & { id: string },
		fetch?: typeof globalThis.fetch
	) {
		return this.extensionsHubRepository.upsertListingTagGroup(
			{
				id: input.id,
				name: input.name
			},
			fetch
		);
	}
}
