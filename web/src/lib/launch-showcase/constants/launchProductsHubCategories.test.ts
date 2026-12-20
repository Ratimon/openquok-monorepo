import { describe, expect, it } from 'vitest';

import {
	expandLaunchProductsCategoryTagSlugs,
	getLaunchProductsHubCategoryBySlug,
	LAUNCH_PRODUCTS_HUB_CATEGORIES
} from '$lib/launch-showcase/constants/launchProductsHubCategories';
import { launchProductProfileTagsMatchMemberSlugs } from '$lib/launch-showcase/utils/hub/launchProductProfileTagsMatchMemberSlugs';

describe('launchProductsHubCategories', () => {
	it('lists curated categories with member tag slugs', () => {
		expect(LAUNCH_PRODUCTS_HUB_CATEGORIES.length).toBeGreaterThan(0);
		for (const category of LAUNCH_PRODUCTS_HUB_CATEGORIES) {
			expect(category.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
			expect(category.tagSlugs.length).toBeGreaterThan(0);
		}
	});

	it('resolves category by slug', () => {
		const devtools = getLaunchProductsHubCategoryBySlug('developer-tools');
		expect(devtools?.name).toBe('Developer tools');
		expect(devtools?.tagSlugs).toContain('api');
		expect(getLaunchProductsHubCategoryBySlug('unknown')).toBeUndefined();
		expect(getLaunchProductsHubCategoryBySlug('  ')).toBeUndefined();
	});

	it('expands category slug to member tag slugs for API OR filter', () => {
		expect(expandLaunchProductsCategoryTagSlugs('ai')).toEqual([
			'ai',
			'machine-learning',
			'llm'
		]);
		expect(expandLaunchProductsCategoryTagSlugs('missing-category')).toBeUndefined();
	});

	it('OR-matches profile labels against any expanded member slug', () => {
		const memberSlugs = expandLaunchProductsCategoryTagSlugs('developer-tools');
		expect(memberSlugs).toBeDefined();
		expect(
			launchProductProfileTagsMatchMemberSlugs(['Design'], memberSlugs!)
		).toBe(false);
		expect(
			launchProductProfileTagsMatchMemberSlugs(['Developer Tools'], memberSlugs!)
		).toBe(true);
		expect(launchProductProfileTagsMatchMemberSlugs(['API'], memberSlugs!)).toBe(true);
	});
});