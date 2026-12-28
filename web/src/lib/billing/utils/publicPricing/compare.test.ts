import { describe, expect, it } from 'vitest';

import { icons } from '$data/icons';
import {
	PUBLIC_PRICING_COMPARE_ROWS
} from '$lib/billing/constants/publicPricingCatalog';
import {
	allowsPublicPricingOneTimeCadence,
	groupPublicPricingCompareRowsBySection,
	publicPricingCompareRowLabelIcons,
	publicPricingCompareSectionFragmentId,
	PUBLIC_PRICING_COMPARE_ROW_SECTION,
	PUBLIC_PRICING_COMPARE_SECTION_ORDER,
	subscriptionPeriodFromCadence
} from '$lib/billing/utils/publicPricing/compare';

describe('publicPricing compare sections', () => {
	it('maps every catalog compare row to a section', () => {
		for (const row of PUBLIC_PRICING_COMPARE_ROWS) {
			expect(PUBLIC_PRICING_COMPARE_ROW_SECTION[row.id]).toBeTruthy();
		}
	});

	it('builds stable in-page fragment ids per section', () => {
		for (const sectionId of PUBLIC_PRICING_COMPARE_SECTION_ORDER) {
			expect(publicPricingCompareSectionFragmentId(sectionId)).toBe(
				`pricing-compare-${sectionId}`
			);
		}
	});

	it('groups visible rows under section order keys', () => {
		const grouped = groupPublicPricingCompareRowsBySection(PUBLIC_PRICING_COMPARE_ROWS);
		expect([...grouped.keys()]).toEqual([...PUBLIC_PRICING_COMPARE_SECTION_ORDER]);
		const totalRows = [...grouped.values()].reduce((sum, rows) => sum + rows.length, 0);
		expect(totalRows).toBe(PUBLIC_PRICING_COMPARE_ROWS.length);
	});
});

describe('publicPricing cadence', () => {
	it('resolves subscription period from cadence', () => {
		expect(subscriptionPeriodFromCadence('YEARLY')).toBe('YEARLY');
		expect(subscriptionPeriodFromCadence('MONTHLY')).toBe('MONTHLY');
		expect(subscriptionPeriodFromCadence('ALL', 'YEARLY')).toBe('YEARLY');
		expect(subscriptionPeriodFromCadence('ONE_TIME')).toBe('MONTHLY');
	});

	it('allows one-time cadence only on launch-friendly product lines', () => {
		expect(allowsPublicPricingOneTimeCadence('all')).toBe(true);
		expect(allowsPublicPricingOneTimeCadence('launchpad')).toBe(true);
		expect(allowsPublicPricingOneTimeCadence('social')).toBe(false);
	});
});

describe('publicPricingCompareRowLabelIcons', () => {
	it('returns overlapping icon sets for automate integration rows', () => {
		const mcpIcons = publicPricingCompareRowLabelIcons('mcp_server');
		const browserIcons = publicPricingCompareRowLabelIcons('browser_extension');
		const agentIcons = publicPricingCompareRowLabelIcons('agent_integrations');

		expect(mcpIcons?.length).toBeGreaterThanOrEqual(6);
		expect(browserIcons).toEqual([
			icons.GoogleChrome.name,
			icons.MicrosoftEdge.name,
			icons.MozillaFirefox.name
		]);
		expect(agentIcons?.length).toBeGreaterThanOrEqual(7);
		expect(agentIcons?.at(-1)).toBe(icons.Terminal.name);
	});

	it('returns channel marks for internal plugs', () => {
		const channelIcons = publicPricingCompareRowLabelIcons('channels');
		expect(channelIcons).toBeDefined();
		expect(channelIcons!.length).toBeGreaterThan(0);
		expect(channelIcons!.length).toBeLessThanOrEqual(8);

		const allChannelIcons = publicPricingCompareRowLabelIcons('channels', { limit: 12 });
		expect(allChannelIcons!.length).toBeGreaterThan(8);

		expect(publicPricingCompareRowLabelIcons('internal_plugs')).toEqual([
			icons.Threads.name,
			icons.X.name,
			icons.LinkedIn.name
		]);
	});

	it('returns undefined for rows without icon stacks', () => {
		expect(publicPricingCompareRowLabelIcons('workspaces')).toBeUndefined();
	});
});