import { loadLaunchProductsHubPage } from '$lib/launch-showcase/server/loadLaunchProductsHubPage.server';

export const ssr = true;

export async function load(event) {
	return loadLaunchProductsHubPage(event);
}