import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

import {
	aggregateWeeklyPostListsUsage,
	formatLaunchPostListsUsageSubtitle,
	launchPostListsWeeklyPercentFromAggregate
} from '$lib/launch-showcase/utils/product/launchPostListsUsageSummary';

const listedEntry = (
	partial: Partial<LaunchShowcaseWorkspaceEntryViewModel> &
		Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku' | 'slug'>
): LaunchShowcaseWorkspaceEntryViewModel =>
	({
		id: partial.slug,
		status: 'approved',
		targetLaunchSku: partial.launchSku,
		productProfileId: 'p1',
		productName: 'Product',
		approvedAt: null,
		weeklyNewListingsUsed: 0,
		weeklyNewListingsLimit: 10,
		...partial
	}) as LaunchShowcaseWorkspaceEntryViewModel;

describe('aggregateWeeklyPostListsUsage', () => {
	it('sums used and caps across listed products', () => {
		const aggregate = aggregateWeeklyPostListsUsage(
			[
				listedEntry({
					slug: 'a',
					launchSku: 'standard',
					weeklyNewListingsUsed: 1,
					weeklyNewListingsLimit: 10
				}),
				listedEntry({
					slug: 'b',
					launchSku: 'premium',
					weeklyNewListingsUsed: 2,
					weeklyNewListingsLimit: 30
				})
			],
			false
		);
		expect(aggregate).toMatchObject({
			used: 3,
			limit: 40,
			listedProductCount: 2,
			unlimited: false
		});
	});

	it('ignores draft listings in totals', () => {
		const aggregate = aggregateWeeklyPostListsUsage(
			[
				listedEntry({ slug: 'a', launchSku: 'standard', weeklyNewListingsUsed: 1 }),
				listedEntry({ slug: 'b', launchSku: 'free', status: 'draft', weeklyNewListingsUsed: 9 })
			],
			false
		);
		expect(aggregate.listedProductCount).toBe(1);
		expect(aggregate.used).toBe(1);
	});
});

describe('formatLaunchPostListsUsageSubtitle', () => {
	it('formats aggregated usage and product count', () => {
		expect(
			formatLaunchPostListsUsageSubtitle(
				{
					weeklyNewListingsUsed: 1,
					weeklyNewListingsLimit: 10,
					chartAutoListIncluded: false
				},
				[
					listedEntry({
						slug: 'a',
						launchSku: 'standard',
						weeklyNewListingsUsed: 1,
						weeklyNewListingsLimit: 10
					}),
					listedEntry({
						slug: 'b',
						launchSku: 'premium',
						weeklyNewListingsUsed: 2,
						weeklyNewListingsLimit: 30
					})
				]
			)
		).toBe('3 of 40 used this week · 2 products listed');
	});
});

describe('launchPostListsWeeklyPercentFromAggregate', () => {
	it('returns usage percent for combined cap', () => {
		expect(
			launchPostListsWeeklyPercentFromAggregate({
				used: 3,
				limit: 40,
				listedProductCount: 2,
				unlimited: false
			})
		).toBe(8);
	});
});