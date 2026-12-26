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
	it('includes a fourth paid launches radial', () => {
		const items = buildLaunchWorkspaceStatsRadialItems(baseSettings, [
			{
				id: '1',
				slug: 'openquok4',
				status: 'draft',
				launchSku: 'standard',
				targetLaunchSku: 'standard',
				productProfileId: 'p1',
				productName: 'OpenQuok',
				approvedAt: null
			}
		]);
		expect(items).toHaveLength(4);
		expect(items[3]?.name).toBe('Paid launches');
		expect(items[3]?.centerLabel).toBe('1');
		expect(items[3]?.usageLabel).toMatch(/openquok4/);
	});
});