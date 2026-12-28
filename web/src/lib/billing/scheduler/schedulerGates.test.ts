import { describe, expect, it } from 'vitest';

import {
	buildSchedulingStatsRadialItem,
	isSchedulingNotIncludedOnPlan,
	isSocialSchedulerAccessBlocked,
	SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT,
	schedulerBillingSubscribePathSegment
} from '$lib/billing/scheduler/schedulerGates';

describe('schedulerGates — scheduling access', () => {
	it('treats zero monthly posts as not included', () => {
		expect(isSchedulingNotIncludedOnPlan(0)).toBe(true);
		expect(isSchedulingNotIncludedOnPlan(null)).toBe(false);
	});

	it('blocks scheduler when subscription locked or quota missing', () => {
		expect(
			isSocialSchedulerAccessBlocked({
				subscriptionSchedulerLocked: true,
				allowedPostsPerMonth: 100
			})
		).toBe(true);
		expect(
			isSocialSchedulerAccessBlocked({
				subscriptionSchedulerLocked: false,
				allowedPostsPerMonth: 0
			})
		).toBe(true);
		expect(
			isSocialSchedulerAccessBlocked({
				subscriptionSchedulerLocked: false,
				allowedPostsPerMonth: 50
			})
		).toBe(false);
	});
});

describe('schedulerGates — subscription feature locks', () => {
	it('scheduler subscribe CTAs use billing social tab', () => {
		expect(SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT).toBe('account/billing');
		expect(schedulerBillingSubscribePathSegment()).toBe(SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT);
	});
});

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