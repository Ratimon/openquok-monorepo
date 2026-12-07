import {
	COMPARE_HUB_BASE_SLUG,
	listComparePairsForHub
} from '$lib/content/constants/competitors';
import type { CompareProductCategory } from '$lib/content/constants/competitors/types';

import { absoluteComparePairUrl } from './catalogToolUrls';
import type { CatalogMcpServerDeps, CatalogToolResult } from './catalogToolTypes';

function parseCompareCategory(value: string | undefined): CompareProductCategory | undefined {
	const key = value?.trim();
	if (key === 'social_scheduling' || key === 'directory_submission') return key;
	return undefined;
}

export function executeListComparePages(
	input: { category?: string },
	deps: CatalogMcpServerDeps
): CatalogToolResult<{
	category: CompareProductCategory | 'all';
	pairs: Array<{
		productASlug: string;
		productBSlug: string;
		productBName: string;
		url: string;
	}>;
}> {
	const category = parseCompareCategory(input.category);
	const socialPairs = listComparePairsForHub(COMPARE_HUB_BASE_SLUG, 'social_scheduling');
	const directoryPairs = listComparePairsForHub(COMPARE_HUB_BASE_SLUG, 'directory_submission');

	const source =
		category === 'social_scheduling'
			? socialPairs
			: category === 'directory_submission'
				? directoryPairs
				: [...socialPairs, ...directoryPairs];

	const pairs = source.map((pair) => ({
		productASlug: pair.productASlug,
		productBSlug: pair.productBSlug,
		productBName: pair.productBName,
		url: absoluteComparePairUrl(deps.siteUrl, pair.productASlug, pair.productBSlug)
	}));

	return {
		ok: true,
		data: {
			category: category ?? 'all',
			pairs
		}
	};
}