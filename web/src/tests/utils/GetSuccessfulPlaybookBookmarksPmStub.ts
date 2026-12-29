import type { ListingProgrammerModel } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';

/** Minimal bookmark rows for extensions-hub `getMyBookmarks` playbook tests. */
export function GetSuccessfulPlaybookBookmarksPmStub(): Pick<ListingProgrammerModel, 'id'>[] {
	return [{ id: 'stack-1' }, { id: 'stack-2' }];
}