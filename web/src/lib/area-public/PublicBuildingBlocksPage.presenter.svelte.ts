import type {
	ExtensionCardViewModel,
	ExtensionCategoryViewModel,
	ExtensionsHubStatsViewModel,
	ExtensionsHubViewModel,
	ExtensionsTagFilterViewModel,
	ExtensionsHubPresenter,
	ListingBookmarkKind,
	ListingBookmarkToggleResultViewModel
} from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { ExtensionsHubFilters } from '$lib/extensions-hub/extensions-hub.types';
import type { ListingRepository } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';

import { buildExtensionsHubNavigationUrl, parseExtensionsHubQueryFiltersFromUrl } from '$lib/extensions-hub/utils/buildExtensionsHubNavigationUrl';

export type {
	ExtensionCardViewModel,
	ExtensionCategoryViewModel,
	ExtensionsHubStatsViewModel,
	ExtensionsHubViewModel
};

export class PublicBuildingBlocksPagePresenter {
	public hubVm: ExtensionsHubViewModel | null = $state(null);
	public filtersVm: ExtensionsHubFilters = $state({ type: 'all', sort: 'newest' });
	public filteredBuildingBlocksVm: ExtensionCardViewModel[] = $state([]);
	public statsVm: ExtensionsHubStatsViewModel = $state({
		total: 0,
		official: 0,
		community: 0,
		categories: 0
	});

	constructor(
		private readonly extensionsHubPresenter: ExtensionsHubPresenter,
		private readonly extensionsHubRepository: ListingRepository
	) {}

	parseFiltersFromUrl(searchParams: URLSearchParams): ExtensionsHubFilters {
		return parseExtensionsHubQueryFiltersFromUrl(searchParams);
	}

	buildFilterUrl(
		current: ExtensionsHubFilters,
		overrides: Partial<ExtensionsHubFilters>
	): string {
		return buildExtensionsHubNavigationUrl(current, overrides);
	}

	applyClientFilters(
		buildingBlocks: ExtensionCardViewModel[],
		filters: ExtensionsHubFilters,
		tagFilterVm?: ExtensionsTagFilterViewModel
	): ExtensionCardViewModel[] {
		return this.extensionsHubPresenter.filterAndSortExtensions(buildingBlocks, filters, tagFilterVm);
	}

	/** Stateless — safe for `+page.server.ts` (SSR). */
	async loadBuildingBlocksHubStateless(params: {
		fetch?: typeof globalThis.fetch;
		limit?: number;
	}): Promise<ExtensionsHubViewModel> {
		return this.extensionsHubPresenter.loadExtensionsHubStateless(params);
	}

	/** Stateful — assigns hub, filters, filtered list, and stats. */
	syncHubFromLoad(params: {
		hub: ExtensionsHubViewModel;
		filters: ExtensionsHubFilters;
	}): void {
		this.hubVm = params.hub;
		this.filtersVm = params.filters;
		this.filteredBuildingBlocksVm = this.applyClientFilters(params.hub.extensions, params.filters);
		this.statsVm = this.extensionsHubPresenter.computeHubStats(
			params.hub.extensions,
			params.hub.categories
		);
	}

	/** Update filters and recompute filtered building blocks (client-side). */
	updateFilters(overrides: Partial<ExtensionsHubFilters>): string {
		const nextFilters: ExtensionsHubFilters = { ...this.filtersVm, ...overrides };
		this.filtersVm = nextFilters;
		if (this.hubVm) {
			this.filteredBuildingBlocksVm = this.applyClientFilters(this.hubVm.extensions, nextFilters);
		}
		return this.buildFilterUrl(nextFilters, {});
	}

	async loadBookmarkedIdsMap(fetch?: typeof globalThis.fetch): Promise<Record<string, boolean>> {
		const listings = await this.extensionsHubRepository.getMyBookmarks(fetch);
		return Object.fromEntries(listings.map((listing) => [listing.id, true]));
	}

	async toggleBookmark(
		listingId: string,
		nextBookmarked: boolean,
		_listingKind: ListingBookmarkKind = 'extension'
	): Promise<ListingBookmarkToggleResultViewModel> {
		const resultPm = nextBookmarked
			? await this.extensionsHubRepository.addBookmark(listingId)
			: await this.extensionsHubRepository.removeBookmark(listingId);
		if (!resultPm.ok) return { ok: false, error: resultPm.error };
		return { ok: true, bookmarked: nextBookmarked };
	}
}
