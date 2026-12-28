import type {
	ListingTagGroupProgrammerModel,
	ListingTagProgrammerModel,
	ListingRepository
} from '$lib/extensions-hub/ExtensionsHub.repository.svelte';
import type { ListingTagFormSchemaType } from '$lib/extensions-hub/extensions-hub.types';

import { stringToSlug } from '$lib/ui/helpers/common';

export function buildListingTagViewModelFromUpsert(params: {
	id: string;
	name: string;
	description: string | null | undefined;
	tagGroups: ListingTagGroupProgrammerModel[];
}): ListingTagProgrammerModel {
	return {
		id: params.id,
		name: params.name,
		slug: stringToSlug(params.name),
		description: params.description ?? null,
		headline: null,
		emoji: null,
		color: null,
		imageUrlHero: null,
		imageUrlSmall: null,
		href: null,
		tagGroups: [...params.tagGroups].sort((a, b) => a.name.localeCompare(b.name))
	};
}

export class UpsertExtensionsHubTagModalPresenter {
	constructor(private readonly extensionsHubRepository: ListingRepository) {}

	public async createListingTag(
		input: Omit<ListingTagFormSchemaType, 'id'>,
		tagGroupIds: string[],
		fetch?: typeof globalThis.fetch
	) {
		return this.extensionsHubRepository.upsertListingTag(
			{
				name: input.name,
				description: input.description ?? null
			},
			tagGroupIds,
			fetch
		);
	}

	public async updateListingTag(
		input: ListingTagFormSchemaType & { id: string },
		tagGroupIds: string[],
		fetch?: typeof globalThis.fetch
	) {
		return this.extensionsHubRepository.upsertListingTag(
			{
				id: input.id,
				name: input.name,
				description: input.description ?? null
			},
			tagGroupIds,
			fetch
		);
	}
}
