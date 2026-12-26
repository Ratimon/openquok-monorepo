import {
	getRootPathAnalytics,
	getRootPathCalendar,
	getRootPathPlugs,
	getRootPathTemplates
} from '$lib/area-protected/getRootPathProtectedArea';
import {
	ACCOUNT_BILLING_TAB_SOCIAL,
	accountBillingTabPathSegment
} from '$lib/billing/constants/accountBillingTabs';

/** Route segments locked for free workspaces without an active subscription. */
export const SCHEDULER_SIDEBAR_SEGMENTS: readonly string[] = [
	getRootPathCalendar(),
	getRootPathTemplates(),
	getRootPathPlugs(),
	getRootPathAnalytics()
] as const;

export function isSchedulerSidebarSegment(segment: string): boolean {
	return SCHEDULER_SIDEBAR_SEGMENTS.includes(segment);
}

/**
 * Path segment (no leading slash) for scheduler subscribe CTAs (`/account/billing`).
 * Pass through {@link route} / {@link url}.
 */
export const SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT = accountBillingTabPathSegment(
	ACCOUNT_BILLING_TAB_SOCIAL
);

export function schedulerBillingSubscribePathSegment(): string {
	return SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT;
}

/** Free workspaces without an active subscription or paid trial — scheduler and directory auto-submit stay locked. */
export function isSubscriptionSchedulerLocked(subscriptionSchedulerLocked: boolean): boolean {
	return subscriptionSchedulerLocked;
}