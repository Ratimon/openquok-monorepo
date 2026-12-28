import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseWorkspaceSettingsViewModel } from '$lib/launch-showcase/launch-showcase.types';

import { buildLaunchWorkspaceStatsRadialItems } from '$lib/launch-showcase/utils/product/launchWorkspaceStatsRadials';

const baseSettings = {
	defaultImportProductProfileId: null,
	creditBalance: 0,
	bundledLaunchSku: null,
	bundledLaunchGrantConsumed: false,
	primaryListingSlug: 'openquok4',
	primaryLaunchSku: 'standard' as const,
	freeLaunchAvailable: true,
	freeLaunchListingSlug: null,
	weeklyNewListingsUsed: 1,
	weeklyNewListingsLimit: 10,
	onChartPostGroups: 1,
	websiteDofollow: false,
	nextQualifyingNoteBy: null,
	chartAutoListIncluded: false,
	schedulerTrialBlocksLaunch: false
} satisfies LaunchShowcaseWorkspaceSettingsViewModel;

describe('buildLaunchWorkspaceStatsRadialItems', () => {
	it('includes workspace wallet radials without a single-listing leaderboard card', () => {
		const items = buildLaunchWorkspaceStatsRadialItems(baseSettings, [
			{
				id: '1',
				slug: 'openquok4',
				status: 'draft',
				launchSku: 'standard',
				targetLaunchSku: 'standard',
				productProfileId: 'p1',
				productName: 'OpenQuok',
				approvedAt: null,
				weeklyNewListingsUsed: 0,
				weeklyNewListingsLimit: 10
			}
		]);
		expect(items).toHaveLength(3);
		expect(items.map((item) => item.name)).toEqual([
			'Credits',
			'Post lists this week',
			'Paid launches'
		]);
		expect(items[2]?.centerLabel).toBe('1');
		expect(items[2]?.usageLabel).toMatch(/openquok4/);
	});
});