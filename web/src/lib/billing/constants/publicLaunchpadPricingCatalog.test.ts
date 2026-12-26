import { describe, expect, it } from 'vitest';

import {
	launchpadCompareCellsForRow,
	PUBLIC_LAUNCHPAD_COMPARE_ROWS
} from '$lib/billing/constants/publicLaunchpadPricingCatalog';

describe('publicLaunchpadPricingCatalog', () => {
	it('does not expose concurrent chart row', () => {
		expect(PUBLIC_LAUNCHPAD_COMPARE_ROWS.map((row) => row.id)).not.toContain('concurrent_chart_slots');
	});

	it('weekly cap shows limits for each one-time launch SKU', () => {
		const cells = launchpadCompareCellsForRow('weekly_new_listing_cap');
		expect(cells.free).toEqual({ kind: 'text', text: '5 / week' });
		expect(cells.standard).toEqual({ kind: 'text', text: '10 / week' });
		expect(cells.premium).toEqual({ kind: 'text', text: '30 / week' });
	});

	it('standard paid launch page and dofollow copy matches product rules', () => {
		const page = launchpadCompareCellsForRow('published_product_page');
		expect(page.standard).toEqual({ kind: 'text', text: 'Lifetime' });
		expect(page.premium).toEqual({ kind: 'text', text: 'Lifetime' });

		const dofollowWindow = launchpadCompareCellsForRow('dofollow_primary_link');
		expect(dofollowWindow.standard).toEqual({ kind: 'text', text: '6 months after approval' });
		expect(dofollowWindow.premium).toEqual({ kind: 'text', text: 'Lifetime' });

		const dofollowKeep = launchpadCompareCellsForRow('dofollow_keep_active');
		expect(dofollowKeep.standard).toEqual({
			kind: 'text',
			text: 'Outside note every 30 days (after month 6)'
		});
		expect(dofollowKeep.premium).toEqual({ kind: 'text', text: 'Not required' });
	});

});