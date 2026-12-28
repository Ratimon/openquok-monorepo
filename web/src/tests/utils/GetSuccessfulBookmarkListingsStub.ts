import type { ListingProgrammerModel } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';

/** Minimal bookmark rows for `getMyBookmarks` presenter tests. */
export function GetSuccessfulBookmarkListingsStub(): Pick<ListingProgrammerModel, 'id'>[] {
	return [{ id: 'stack-1' }, { id: 'stack-2' }];
}
