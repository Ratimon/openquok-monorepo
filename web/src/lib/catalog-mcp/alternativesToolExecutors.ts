import { getRootPathPublicAlternatives } from '$lib/area-public/constants/getRootPathPublicAlternatives';
import {
	ALTERNATIVES_TARGET_SLUGS,
	COMPARE_HUB_BASE_SLUG,
	getCompareProduct,
	getCompareProductCategory
} from '$lib/content/constants/competitors';
import { route } from '$lib/utils/path';
import type { CompareProductCategory, CompareProductSlug } from '$lib/content/constants/competitors/types';

import { absoluteAlternativesTargetUrl, absoluteComparePairUrl } from './catalogToolUrls';
import type { CatalogMcpServerDeps, CatalogToolResult } from './catalogToolTypes';

function parseCompareCategory(value: string | undefined): CompareProductCategory | undefined {
	const key = value?.trim();
	if (key === 'social_scheduling' || key === 'directory_submission') return key;
	return undefined;
}

function listAlternativesSlugsForCategory(
	category: CompareProductCategory | undefined
): CompareProductSlug[] {
	const slugs: CompareProductSlug[] = [COMPARE_HUB_BASE_SLUG, ...ALTERNATIVES_TARGET_SLUGS];
	const unique = [...new Set(slugs)];
	if (!category) return unique;
	return unique.filter((slug) => {
		const product = getCompareProduct(slug);
		if (!product) return false;
		return getCompareProductCategory(product) === category;
	});
}

export function executeListAlternativesPages(
	input: { category?: string },
	deps: CatalogMcpServerDeps
): CatalogToolResult<{
	category: CompareProductCategory | 'all';
	hubUrl: string;
	pages: Array<{
		targetSlug: string;
		name: string;
		productCategory: CompareProductCategory;
		url: string;
		openquokCompareUrl: string | null;
	}>;
}> {
	const category = parseCompareCategory(input.category);
	const slugs = listAlternativesSlugsForCategory(category);
	const origin = deps.siteUrl.replace(/\/$/, '');

	const pages = slugs.flatMap((targetSlug) => {
		const product = getCompareProduct(targetSlug);
		if (!product) return [];
		const productCategory = getCompareProductCategory(product);
		const openquokCompareUrl =
			targetSlug === COMPARE_HUB_BASE_SLUG
				? null
				: absoluteComparePairUrl(origin, COMPARE_HUB_BASE_SLUG, targetSlug);
		return [
			{
				targetSlug: product.slug,
				name: product.name,
				productCategory,
				url: absoluteAlternativesTargetUrl(origin, product.slug),
				openquokCompareUrl
			}
		];
	});

	pages.sort((a, b) => a.name.localeCompare(b.name));

	return {
		ok: true,
		data: {
			category: category ?? 'all',
			hubUrl: `${origin}${route(getRootPathPublicAlternatives())}`,
			pages
		}
	};
}