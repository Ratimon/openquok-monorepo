import { UNLIMITED_POSTS_PER_MONTH } from 'openquok-common';

import {
	getRootPathAnalytics,
	getRootPathCalendar,
	getRootPathPlugs,
	getRootPathTemplates
} from '$lib/area-protected/getRootPathProtectedArea';
import {
	ACCOUNT_BILLING_TAB_SOCIAL,
	accountBillingTabPathSegment
} from '$lib/billing/account/accountBillingRoutes';
import type { AccountStatsRadialItem } from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';

/** Inline copy on locked scheduling tiles and compact stats. */
export const SCHEDULING_NOT_INCLUDED_STRIP_DESCRIPTION =
	'Upgrade for social scheduling. Subscribe or buy credits.';

export const SCHEDULING_NOT_INCLUDED_USAGE_LABEL = 'Not included on Free';

export const SCHEDULING_NOT_INCLUDED_MODAL_TITLE = 'Upgrade for social scheduling';

export const SCHEDULING_NOT_INCLUDED_MODAL_DESCRIPTION =
	'Free has no included monthly posts. Subscribe, start a trial, or use launch credits (one credit per scheduled post).';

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

function usagePercent(current: number, allowed: number | null): number {
	if (allowed == null || allowed < 1) return 0;
	return Math.min(Math.round((current / allowed) * 100), 100);
}

function countUsageLabel(current: number, allowed: number | null): string {
	if (allowed == null || allowed < 1) return `${current} used`;
	return `${current} of ${allowed} used`;
}

function isCountAtCap(current: number, allowed: number | null): boolean {
	return allowed != null && allowed >= 1 && current >= allowed;
}

function capLockedStat(
	name: string,
	current: number,
	allowed: number | null,
	billingHref: string,
	opts: {
		modalTitle: string;
		modalDescription: string;
		shortDescription: string;
	}
): AccountStatsRadialItem {
	const usageLabel = countUsageLabel(current, allowed);
	return {
		name,
		capacity: 0,
		usageLabel,
		locked: {
			title: 'Limit reached',
			description: `${usageLabel}. ${opts.shortDescription}`,
			href: billingHref,
			modalTitle: opts.modalTitle,
			modalDescription: opts.modalDescription
		}
	};
}

export type BuildSchedulingStatsRadialItemParams = {
	postsUsedThisMonth: number;
	allowedPostsPerMonth: number | null;
	billingHref: string;
	schedulerUpgradeHref: string;
};

export function buildSchedulingStatsRadialItem(
	params: BuildSchedulingStatsRadialItemParams
): AccountStatsRadialItem {
	const { postsUsedThisMonth, allowedPostsPerMonth, billingHref, schedulerUpgradeHref } = params;

	const schedulingUnlimited =
		allowedPostsPerMonth == null || allowedPostsPerMonth >= UNLIMITED_POSTS_PER_MONTH;

	const postsPerMonthLimit: number | null = schedulingUnlimited
		? null
		: (allowedPostsPerMonth ?? 0);

	const schedulingUsageLabel = schedulingUnlimited
		? `${postsUsedThisMonth} scheduled this month`
		: countUsageLabel(postsUsedThisMonth, postsPerMonthLimit);

	const schedulingNotIncluded = isSchedulingNotIncludedOnPlan(allowedPostsPerMonth);

	if (schedulingNotIncluded) {
		return {
			name: 'Scheduling',
			capacity: 0,
			usageLabel: SCHEDULING_NOT_INCLUDED_USAGE_LABEL,
			locked: {
				title: 'Not included',
				description: SCHEDULING_NOT_INCLUDED_STRIP_DESCRIPTION,
				href: schedulerUpgradeHref,
				modalTitle: SCHEDULING_NOT_INCLUDED_MODAL_TITLE,
				modalDescription: SCHEDULING_NOT_INCLUDED_MODAL_DESCRIPTION
			}
		};
	}

	if (isCountAtCap(postsUsedThisMonth, postsPerMonthLimit)) {
		return capLockedStat('Scheduling', postsUsedThisMonth, postsPerMonthLimit, billingHref, {
			shortDescription: 'Upgrade to schedule more posts this month.',
			modalTitle: 'Upgrade to schedule more posts',
			modalDescription:
				'Your plan has reached its posts-per-month limit for this billing month. Upgrade to schedule more posts.'
		});
	}

	return {
		name: 'Scheduling',
		capacity: schedulingUnlimited
			? 0
			: usagePercent(postsUsedThisMonth, postsPerMonthLimit),
		centerLabel: schedulingUnlimited ? 'Unlimited' : undefined,
		usageLabel: schedulingUsageLabel
	};
}