import { describe, expect, it } from 'vitest';

import {
	isSchedulingNotIncludedOnPlan,
	isSocialSchedulerAccessBlocked
} from '$lib/billing/utils/schedulingAccess';

describe('schedulingAccess', () => {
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