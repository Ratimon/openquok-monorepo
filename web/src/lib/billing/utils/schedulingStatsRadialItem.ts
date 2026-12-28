import { UNLIMITED_POSTS_PER_MONTH } from 'openquok-common';

import {
	SCHEDULING_NOT_INCLUDED_MODAL_DESCRIPTION,
	SCHEDULING_NOT_INCLUDED_MODAL_TITLE,
	SCHEDULING_NOT_INCLUDED_STRIP_DESCRIPTION,
	SCHEDULING_NOT_INCLUDED_USAGE_LABEL
} from '$lib/billing/constants/schedulingLockedCopy';
import { isSchedulingNotIncludedOnPlan } from '$lib/billing/utils/schedulingAccess';
import type { AccountStatsRadialItem } from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';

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