import { publicExtensionsHubBookmarksPresenter } from '$lib/extensions-hub/index';

export async function hydratePublicListingBookmarksForHub(
	isLoggedIn: boolean,
	fetch?: typeof globalThis.fetch
): Promise<void> {
	await publicExtensionsHubBookmarksPresenter.hydrate(isLoggedIn, fetch);
}
