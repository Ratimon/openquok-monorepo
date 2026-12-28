import { publicBuildingBlocksPagePresenter, publicPlaybooksPagePresenter } from '$lib/area-public';
import { HUB_LIST_FETCH_LIMIT } from '$lib/extensions-hub/utils/hubListPagination';
import type { CatalogHubNavCounts } from '$lib/ui/templates/public-hub/catalogHubNavCounts.types';

export async function loadCatalogHubNavCounts(
	fetch: typeof globalThis.fetch
): Promise<CatalogHubNavCounts> {
	const [buildingBlocksHub, playbooksHub] = await Promise.all([
		publicBuildingBlocksPagePresenter.loadBuildingBlocksHubStateless({
			fetch,
			limit: HUB_LIST_FETCH_LIMIT
		}),
		publicPlaybooksPagePresenter.loadPlaybooksHubStateless({
			fetch,
			limit: HUB_LIST_FETCH_LIMIT
		})
	]);

	return {
		buildingBlocks: buildingBlocksHub.extensions.length,
		playbooks: playbooksHub.stacks.length
	};
}

export function buildCatalogHubNavCounts(params: {
	buildingBlocks: number;
	playbooks: number;
}): CatalogHubNavCounts {
	return {
		buildingBlocks: params.buildingBlocks,
		playbooks: params.playbooks
	};
}

export async function loadCatalogHubNavCountsPeerPlaybooks(
	fetch: typeof globalThis.fetch,
	buildingBlocksCount: number
): Promise<CatalogHubNavCounts> {
	const playbooksHub = await publicPlaybooksPagePresenter.loadPlaybooksHubStateless({
		fetch,
		limit: HUB_LIST_FETCH_LIMIT
	});
	return buildCatalogHubNavCounts({
		buildingBlocks: buildingBlocksCount,
		playbooks: playbooksHub.stacks.length
	});
}

export async function loadCatalogHubNavCountsPeerBuildingBlocks(
	fetch: typeof globalThis.fetch,
	playbooksCount: number
): Promise<CatalogHubNavCounts> {
	const buildingBlocksHub = await publicBuildingBlocksPagePresenter.loadBuildingBlocksHubStateless({
		fetch,
		limit: HUB_LIST_FETCH_LIMIT
	});
	return buildCatalogHubNavCounts({
		buildingBlocks: buildingBlocksHub.extensions.length,
		playbooks: playbooksCount
	});
}