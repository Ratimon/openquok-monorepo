import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';

/**
 * Public launch products hub (`/products`, categories, tags): thin view-model helpers.
 * Server loads stay in `loadLaunchProductsHubPage.server.ts`.
 */
export class PublicLaunchProductsHubPagePresenter {
	readonly defaultHeroDescription = PUBLIC_LAUNCH_PRODUCTS_HUB.description;
}