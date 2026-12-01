import { describe, expect, it } from 'vitest';

import {
	formatBuildBacklinksCategorySiteRollup,
	formatBuildBacklinksHubHeroDescription
} from './buildBuildBacklinksHubStats';

describe('formatBuildBacklinksHubHeroDescription', () => {
	it('includes formatted counts in the hero copy', () => {
		const description = formatBuildBacklinksHubHeroDescription({
			sites: 42,
			opportunities: 120,
			freeOrFreemium: 95,
			quickWins: 18,
			categories: 6
		});

		expect(description).toContain('42 platforms');
		expect(description).toContain('120 link-building opportunities');
		expect(description).toContain('95 paths are free or freemium');
		expect(description).toContain('18 are quick wins');
	});
});

describe('formatBuildBacklinksCategorySiteRollup', () => {
	it('lists sorted site titles for category hero copy', () => {
		const rollup = formatBuildBacklinksCategorySiteRollup(
			[{ title: 'Fazier' }, { title: 'Uneed' }, { title: 'Nick Launches' }],
			3
		);

		expect(rollup).toContain('Published sites in this category (3)');
		expect(rollup).toContain('Fazier');
		expect(rollup).toContain('Nick Launches');
		expect(rollup).not.toContain('Showing');
	});

	it('notes pagination when the filtered count exceeds the current page', () => {
		const rollup = formatBuildBacklinksCategorySiteRollup([{ title: 'Uneed' }], 10);

		expect(rollup).toContain('Showing 1 of 10');
	});
});
