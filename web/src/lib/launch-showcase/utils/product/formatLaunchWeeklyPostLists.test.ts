import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseWorkspaceSettingsViewModel } from '$lib/launch-showcase/launch-showcase.types';

import {
	formatEntryWeeklyPostListsLabel,
	formatLaunchWorkspaceEntitlementsOneLiner
} from '$lib/launch-showcase/utils/product/formatLaunchWeeklyPostLists';

const baseSettings = {
	defaultImportProductProfileId: null,
	creditBalance: 3,
	bundledLaunchSku: null,
	bundledLaunchGrantConsumed: false,
	primaryListingSlug: 'a',
	primaryLaunchSku: 'free' as const,
	freeLaunchAvailable: false,
	freeLaunchListingSlug: 'a',
	weeklyNewListingsUsed: 1,
	weeklyNewListingsLimit: 5,
	onChartPostGroups: 1,
	websiteDofollow: false,
	nextQualifyingNoteBy: null,
	chartAutoListIncluded: false,
	schedulerTrialBlocksLaunch: false
} satisfies LaunchShowcaseWorkspaceSettingsViewModel;

describe('formatEntryWeeklyPostListsLabel', () => {
	it('formats capped weekly usage', () => {
		expect(
			formatEntryWeeklyPostListsLabel({ weeklyNewListingsUsed: 1, weeklyNewListingsLimit: 5 })
		).toBe('1/5');
	});

	it('hints extra post lists when at cap with launch credit balance', () => {
		expect(
			formatEntryWeeklyPostListsLabel(
				{ weeklyNewListingsUsed: 5, weeklyNewListingsLimit: 5 },
				{ creditBalance: 2 }
			)
		).toBe('5/5 (+ extra list)');
	});

	it('formats unlimited plans', () => {
		expect(
			formatEntryWeeklyPostListsLabel({ weeklyNewListingsUsed: 4, weeklyNewListingsLimit: null })
		).toBe('Unlimited (4)');
	});
});

describe('formatLaunchWorkspaceEntitlementsOneLiner', () => {
	it('shows remaining grants and wallet (not listing row counts)', () => {
		expect(
			formatLaunchWorkspaceEntitlementsOneLiner({
				...baseSettings,
				freeLaunchAvailable: false,
				bundledLaunchSku: 'standard',
				bundledLaunchGrantConsumed: true,
				creditBalance: 3
			})
		).toBe(
			'Free launch: used · Standard launch credit: 0 · Premium launch credit: 0 · Launch credits: 3'
		);
	});

	it('shows unconsumed bundled standard credit for subscribers', () => {
		expect(
			formatLaunchWorkspaceEntitlementsOneLiner({
				...baseSettings,
				freeLaunchAvailable: true,
				bundledLaunchSku: 'standard',
				bundledLaunchGrantConsumed: false,
				creditBalance: 0
			})
		).toBe(
			'Free launch: available · Standard launch credit: 1 · Premium launch credit: 0 · Launch credits: 0'
		);
	});

	it('maps ultimate bundled grant to premium credit only', () => {
		expect(
			formatLaunchWorkspaceEntitlementsOneLiner({
				...baseSettings,
				freeLaunchAvailable: true,
				bundledLaunchSku: 'premium',
				bundledLaunchGrantConsumed: false,
				creditBalance: 0
			})
		).toBe(
			'Free launch: available · Standard launch credit: 0 · Premium launch credit: 1 · Launch credits: 0'
		);
	});
});