import { describe, expect, it } from 'vitest';

import { buildSchedulingStatsRadialItem } from '$lib/billing/utils/schedulingStatsRadialItem';

describe('buildSchedulingStatsRadialItem', () => {
	const hrefs = {
		billingHref: '/account/billing',
		schedulerUpgradeHref: '/account/billing/subscribe'
	};

	it('returns locked tile when scheduling not included on Free', () => {
		const item = buildSchedulingStatsRadialItem({
			postsUsedThisMonth: 0,
			allowedPostsPerMonth: 0,
			...hrefs
		});
		expect(item.locked?.title).toBe('Not included');
		expect(item.name).toBe('Scheduling');
	});

	it('returns usage ring when under cap', () => {
		const item = buildSchedulingStatsRadialItem({
			postsUsedThisMonth: 10,
			allowedPostsPerMonth: 500,
			...hrefs
		});
		expect(item.locked).toBeUndefined();
		expect(item.usageLabel).toBe('10 of 500 used');
	});
});