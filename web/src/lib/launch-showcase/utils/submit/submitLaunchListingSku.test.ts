import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

import {
	canApplyBundledLaunchGrantForSku,
	checkoutProductForLaunchSku,
	resolveSubmitWizardListingEntry,
	submitFlowNeedsLaunchCheckout,
	submitLaunchUiState
} from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';

function entry(
	partial: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'slug' | 'launchSku'> &
		Partial<LaunchShowcaseWorkspaceEntryViewModel>
): LaunchShowcaseWorkspaceEntryViewModel {
	return {
		id: 'entry-1',
		status: 'draft',
		targetLaunchSku: 'standard',
		productProfileId: 'profile-1',
		productName: null,
		approvedAt: null,
		...partial
	};
}

describe('resolveSubmitWizardListingEntry', () => {
	it('ignores a paid profile listing when the wizard slug differs', () => {
		expect(
			resolveSubmitWizardListingEntry({
				listingSlug: 'openquok6',
				lastSavedEntry: null,
				profileEntry: entry({ slug: 'openquok5', launchSku: 'standard' }),
				workspaceEntries: []
			})
		).toBeNull();
	});

	it('uses the profile entry when slugs match', () => {
		expect(
			resolveSubmitWizardListingEntry({
				listingSlug: 'openquok6',
				lastSavedEntry: null,
				profileEntry: entry({ slug: 'openquok6', launchSku: 'free' }),
				workspaceEntries: []
			})
		).toEqual(entry({ slug: 'openquok6', launchSku: 'free' }));
	});

	it('prefers a fresh workspace list row over a stale lastSavedEntry snapshot', () => {
		expect(
			resolveSubmitWizardListingEntry({
				listingSlug: 'openquok5',
				lastSavedEntry: entry({ slug: 'openquok5', launchSku: 'standard' }),
				profileEntry: entry({ slug: 'openquok5', launchSku: 'standard' }),
				workspaceEntries: [entry({ slug: 'openquok5', launchSku: 'free' })]
			})
		).toEqual(entry({ slug: 'openquok5', launchSku: 'free' }));
	});

	it('uses lastSavedEntry when workspace list has no row for the slug yet', () => {
		expect(
			resolveSubmitWizardListingEntry({
				listingSlug: 'openquok6',
				lastSavedEntry: entry({ slug: 'openquok6', launchSku: 'free' }),
				profileEntry: entry({ slug: 'openquok6', launchSku: 'standard' }),
				workspaceEntries: []
			})
		).toEqual(entry({ slug: 'openquok6', launchSku: 'free' }));
	});

	it('does not use lastSavedEntry when the wizard slug is still empty', () => {
		expect(
			resolveSubmitWizardListingEntry({
				listingSlug: '',
				lastSavedEntry: entry({ slug: 'openquok5', launchSku: 'standard' }),
				profileEntry: entry({ slug: 'openquok5', launchSku: 'standard' }),
				workspaceEntries: []
			})
		).toBeNull();
	});
});

describe('submitLaunchUiState', () => {
	const settingsWithStandardGrant = {
		bundledLaunchSku: 'standard' as const,
		bundledLaunchGrantConsumed: false,
		creditBalance: 0,
		extraSlotExpiresAt: null,
		freeLaunchAvailable: false
	};

	it('needs checkout for paid target without entitled tier', () => {
		expect(submitLaunchUiState('standard', { launchSku: 'free' }, null)).toBe('needs_checkout');
	});

	it('uses bundled grant when configured', () => {
		expect(
			submitLaunchUiState('standard', { launchSku: 'free' }, settingsWithStandardGrant)
		).toBe('bundled_grant');
	});

	it('paid on row when entitled tier matches target', () => {
		expect(submitLaunchUiState('standard', { launchSku: 'standard' }, null)).toBe('paid_on_row');
	});
});

describe('submitFlowNeedsLaunchCheckout', () => {
	const settingsWithStandardGrant = {
		bundledLaunchSku: 'standard' as const,
		bundledLaunchGrantConsumed: false,
		creditBalance: 0,
		extraSlotExpiresAt: null,
		freeLaunchAvailable: false
	};

	it('needs checkout for standard when entry is still free', () => {
		expect(
			submitFlowNeedsLaunchCheckout('standard', { launchSku: 'free' }, null)
		).toBe(true);
	});

	it('skips checkout when bundled standard grant applies', () => {
		expect(
			submitFlowNeedsLaunchCheckout('standard', { launchSku: 'free' }, settingsWithStandardGrant)
		).toBe(false);
	});

	it('needs checkout during scheduler trial even when a bundled grant is configured', () => {
		expect(
			submitFlowNeedsLaunchCheckout('standard', { launchSku: 'free' }, {
				...settingsWithStandardGrant,
				schedulerTrialBlocksLaunch: true
			})
		).toBe(true);
	});

	it('skips checkout when entry already has paid SKU', () => {
		expect(
			submitFlowNeedsLaunchCheckout('standard', { launchSku: 'standard' }, null)
		).toBe(false);
	});
});

describe('checkoutProductForLaunchSku', () => {
	it('maps SKUs to Stripe products', () => {
		expect(checkoutProductForLaunchSku('standard')).toBe('launch_standard');
		expect(checkoutProductForLaunchSku('premium')).toBe('launch_premium');
	});
});

describe('canApplyBundledLaunchGrantForSku', () => {
	it('returns false when grant consumed', () => {
		expect(
			canApplyBundledLaunchGrantForSku(
				{
					bundledLaunchSku: 'standard',
					bundledLaunchGrantConsumed: true,
					creditBalance: 0,
					extraSlotExpiresAt: null,
					freeLaunchAvailable: true,
					schedulerTrialBlocksLaunch: false
				},
				'standard'
			)
		).toBe(false);
	});

	it('returns false on scheduler trial', () => {
		expect(
			canApplyBundledLaunchGrantForSku(
				{
					bundledLaunchSku: 'standard',
					bundledLaunchGrantConsumed: false,
					creditBalance: 0,
					extraSlotExpiresAt: null,
					freeLaunchAvailable: true,
					schedulerTrialBlocksLaunch: true
				},
				'standard'
			)
		).toBe(false);
	});
});