import type { ListingUpsertProgrammerModel } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';

export function GetFailedListingMutationPmStub(
	error = 'Mutation failed.'
): ListingUpsertProgrammerModel {
	return { ok: false, error };
}
