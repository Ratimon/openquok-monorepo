import { UNLIMITED_POSTS_PER_MONTH } from 'openquok-common';

import { isSubscriptionSchedulerLocked } from '$lib/billing/utils/subscriptionFeatureLocks';

export function isSchedulingNotIncludedOnPlan(allowedPostsPerMonth: number | null): boolean {
	const cap = allowedPostsPerMonth;
	const unlimited = cap == null || cap >= UNLIMITED_POSTS_PER_MONTH;
	if (unlimited) return false;
	return (cap ?? 0) < 1;
}

/** Free (no subscription) or plan with zero monthly scheduling quota. */
export function isSocialSchedulerAccessBlocked(params: {
	subscriptionSchedulerLocked: boolean;
	allowedPostsPerMonth: number | null;
}): boolean {
	return (
		isSubscriptionSchedulerLocked(params.subscriptionSchedulerLocked) ||
		isSchedulingNotIncludedOnPlan(params.allowedPostsPerMonth)
	);
}