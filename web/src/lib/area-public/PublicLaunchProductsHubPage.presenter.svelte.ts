import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
import type { LaunchProductsHubSort } from '$lib/launch-showcase/launch-showcase.types';

export type LaunchShowcaseProductCatalogItemViewModel = {
	slug: string;
	name: string;
	tagline: string | null;
	logoUrl: string | null;
	tags: string[];
	approvedAt: string;
	pricingLabel: string | null;
};

export type LaunchShowcaseProductCatalogViewModel = {
	items: LaunchShowcaseProductCatalogItemViewModel[];
	total: number;
	limit: number;
	offset: number;
	sort: LaunchProductsHubSort;
};

export type LaunchShowcaseProductTagViewModel = {
	slug: string;
	label: string;
	count: number;
};

export type LaunchProductsHubCategorySidebarViewModel = {
	slug: string;
	name: string;
	count: number;
};

/**
 * Public launch products hub (`/products`, categories, tags): thin view-model helpers.
 * Server loads stay in `loadLaunchProductsHubPage.server.ts`.
 */
export class PublicLaunchProductsHubPagePresenter {
	readonly defaultHeroDescription = PUBLIC_LAUNCH_PRODUCTS_HUB.description;
}