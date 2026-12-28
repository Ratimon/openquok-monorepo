import type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/launch-showcase.types';

/** Queued, approved, or unpublished — counts as a workspace launch listing for totals. */
export function isLaunchProductListedForUsageTotals(
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'status'>
): boolean {
	return entry.status === 'queued' || entry.status === 'approved' || entry.status === 'unpublished';
}

export type AggregatedWeeklyPostListsUsage = {
	used: number;
	/** Sum of per-listing weekly caps; `null` when subscription includes unlimited chart listing. */
	limit: number | null;
	listedProductCount: number;
	unlimited: boolean;
};

/**
 * Sums weekly post-list usage across listed products (each entry has its own cap/enforcement).
 * Backend uses the same rolling 7-day window for every listing (`rollingWeekStartIso` in launchShowcaseLimits).
 */
export function aggregateWeeklyPostListsUsage(
	entries: readonly LaunchShowcaseWorkspaceEntryViewModel[],
	chartAutoListIncluded: boolean
): AggregatedWeeklyPostListsUsage {
	const listed = entries.filter(isLaunchProductListedForUsageTotals);
	if (chartAutoListIncluded) {
		const used = listed.reduce((sum, e) => sum + e.weeklyNewListingsUsed, 0);
		return {
			used,
			limit: null,
			listedProductCount: listed.length,
			unlimited: true
		};
	}

	if (listed.length === 0) {
		return {
			used: 0,
			limit: null,
			listedProductCount: 0,
			unlimited: false
		};
	}

	let used = 0;
	let limit = 0;
	for (const entry of listed) {
		used += entry.weeklyNewListingsUsed;
		if (entry.weeklyNewListingsLimit != null) {
			limit += entry.weeklyNewListingsLimit;
		}
	}

	return {
		used,
		limit: limit > 0 ? limit : null,
		listedProductCount: listed.length,
		unlimited: false
	};
}

export function launchPostListsWeeklyPercentFromAggregate(
	aggregate: AggregatedWeeklyPostListsUsage
): number {
	if (aggregate.unlimited || aggregate.limit == null || aggregate.limit < 1) return 0;
	return Math.min(Math.round((aggregate.used / aggregate.limit) * 100), 100);
}

/** @deprecated Prefer {@link launchPostListsWeeklyPercentFromAggregate} when entries are loaded. */
export function launchPostListsWeeklyPercent(
	settings: Pick<
		LaunchShowcaseWorkspaceSettingsViewModel,
		'weeklyNewListingsUsed' | 'weeklyNewListingsLimit' | 'chartAutoListIncluded'
	>
): number {
	const weeklyLimit = settings.weeklyNewListingsLimit;
	const weeklyUnlimited = weeklyLimit == null && settings.chartAutoListIncluded;
	if (weeklyUnlimited || weeklyLimit == null || weeklyLimit < 1) return 0;
	return Math.min(
		Math.round((settings.weeklyNewListingsUsed / weeklyLimit) * 100),
		100
	);
}

function listedProductsLabel(count: number): string {
	return count === 1 ? '1 product listed' : `${count} products listed`;
}

export function formatLaunchPostListsUsageSubtitle(
	settings: Pick<
		LaunchShowcaseWorkspaceSettingsViewModel,
		'weeklyNewListingsUsed' | 'weeklyNewListingsLimit' | 'chartAutoListIncluded'
	> | null,
	entries: readonly LaunchShowcaseWorkspaceEntryViewModel[]
): string {
	const chartAutoListIncluded = settings?.chartAutoListIncluded ?? false;
	const aggregate = aggregateWeeklyPostListsUsage(entries, chartAutoListIncluded);

	if (aggregate.listedProductCount === 0) {
		if (!settings) {
			return 'Select a workspace to load Launchpad usage';
		}
		const weeklyUsed = settings.weeklyNewListingsUsed;
		const weeklyLimit = settings.weeklyNewListingsLimit;
		if (weeklyLimit == null && chartAutoListIncluded) {
			return `${weeklyUsed} used this week · 0 products listed`;
		}
		if (weeklyLimit != null) {
			return `${weeklyUsed} of ${weeklyLimit} used this week · 0 products listed`;
		}
		return `${weeklyUsed} used this week · 0 products listed`;
	}

	const inventory = listedProductsLabel(aggregate.listedProductCount);

	if (aggregate.unlimited) {
		return `${aggregate.used} used this week · ${inventory}`;
	}

	if (aggregate.limit != null) {
		return `${aggregate.used} of ${aggregate.limit} used this week · ${inventory}`;
	}

	return `${aggregate.used} used this week · ${inventory}`;
}

export function resolveWeeklyPostListsDisplayAggregate(
	settings: Pick<
		LaunchShowcaseWorkspaceSettingsViewModel,
		'weeklyNewListingsUsed' | 'weeklyNewListingsLimit' | 'chartAutoListIncluded'
	> | null,
	entries: readonly LaunchShowcaseWorkspaceEntryViewModel[]
): AggregatedWeeklyPostListsUsage {
	const chartAutoListIncluded = settings?.chartAutoListIncluded ?? false;
	const aggregate = aggregateWeeklyPostListsUsage(entries, chartAutoListIncluded);
	if (aggregate.listedProductCount > 0) {
		return aggregate;
	}
	if (!settings) {
		return { used: 0, limit: null, listedProductCount: 0, unlimited: false };
	}
	const unlimited = settings.chartAutoListIncluded && settings.weeklyNewListingsLimit == null;
	return {
		used: settings.weeklyNewListingsUsed,
		limit: unlimited ? null : settings.weeklyNewListingsLimit,
		listedProductCount: 0,
		unlimited
	};
}