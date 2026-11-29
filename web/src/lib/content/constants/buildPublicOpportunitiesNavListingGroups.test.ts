import { describe, expect, it } from 'vitest';

import { buildPublicOpportunitiesNavGroupsForTab } from '$lib/content/constants/buildPublicOpportunitiesNavListingGroups';

describe('buildPublicOpportunitiesNavGroupsForTab', () => {
	it('builds backlinks groups with sites per category', () => {
		const groups = buildPublicOpportunitiesNavGroupsForTab('backlinks');
		expect(groups.length).toBeGreaterThan(0);
		const social = groups.find((group) => group.heading === 'Social platforms');
		expect(social?.headingPathname).toContain('social-platforms');
		expect(social?.items.some((item) => item.slug === 'facebook')).toBe(true);
	});

	it('builds playbook and building-block groups from catalog shards', () => {
		const playbooks = buildPublicOpportunitiesNavGroupsForTab('playbook');
		const blocks = buildPublicOpportunitiesNavGroupsForTab('building-blocks');
		expect(playbooks.flatMap((g) => g.items).length).toBeGreaterThan(0);
		expect(blocks.flatMap((g) => g.items).length).toBeGreaterThan(0);
		expect(blocks.map((group) => group.heading)).toEqual(['Skills', 'MCP']);
		expect(blocks.every((group) => group.seeMoreAlways)).toBe(true);
	});
});