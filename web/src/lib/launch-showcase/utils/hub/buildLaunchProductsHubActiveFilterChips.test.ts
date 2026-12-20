import { describe, expect, it } from 'vitest';

import { buildLaunchProductsHubActiveFilterChips } from '$lib/launch-showcase/utils/hub/buildLaunchProductsHubActiveFilterChips';

describe('buildLaunchProductsHubActiveFilterChips', () => {
	it('returns no chips when search is empty', () => {
		expect(buildLaunchProductsHubActiveFilterChips({ sort: 'newest' })).toEqual([]);
	});

	it('includes a clearable chip for search text', () => {
		const chips = buildLaunchProductsHubActiveFilterChips({
			sort: 'name',
			search: 'acme'
		});
		expect(chips).toHaveLength(1);
		expect(chips[0].clear).toEqual({ search: undefined });
		expect(chips[0].phrase).toContain('acme');
	});
});