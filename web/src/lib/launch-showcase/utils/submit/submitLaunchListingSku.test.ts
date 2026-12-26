import { describe, expect, it } from 'vitest';

import {
	canApplyBundledLaunchGrantForSku,
	checkoutProductForLaunchSku,
	launchSkuForWorkspaceUpsert,
	submitFlowNeedsLaunchCheckout,
	workspaceEntryForLaunchCheckoutCta
} from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';

describe('launchSkuForWorkspaceUpsert', () => {
	it('keeps paid SKU when entry already has it', () => {
		expect(
			launchSkuForWorkspaceUpsert('standard', { launchSku: 'standard' })
		).toBe('standard');
	});

	it('stores free on upsert when client requests paid without checkout', () => {
		expect(launchSkuForWorkspaceUpsert('standard', null)).toBe('free');
		expect(launchSkuForWorkspaceUpsert('premium', { launchSku: 'free' })).toBe('free');
	});

	it('preserves existing paid SKU on row when user picks another paid tier in UI', () => {
		expect(
			launchSkuForWorkspaceUpsert('premium', { launchSku: 'standard' })
		).toBe('standard');
	});
});

describe('workspaceEntryForLaunchCheckoutCta', () => {
	it('ignores a paid profile listing when the wizard slug differs', () => {
		expect(
			workspaceEntryForLaunchCheckoutCta({
				listingSlug: 'openquok6',
				lastSavedEntry: null,
				profileEntry: { slug: 'openquok5', launchSku: 'standard' }
			})
		).toBeNull();
	});

	it('uses the profile entry when slugs match', () => {
		expect(
			workspaceEntryForLaunchCheckoutCta({
				listingSlug: 'openquok6',
				lastSavedEntry: null,
				profileEntry: { slug: 'openquok6', launchSku: 'free' }
			})
		).toEqual({ slug: 'openquok6', launchSku: 'free' });
	});

	it('prefers a fresh workspace list row over a stale lastSavedEntry snapshot', () => {
		expect(
			workspaceEntryForLaunchCheckoutCta({
				listingSlug: 'openquok5',
				lastSavedEntry: { slug: 'openquok5', launchSku: 'standard' },
				profileEntry: { slug: 'openquok5', launchSku: 'standard' },
				workspaceEntries: [{ slug: 'openquok5', launchSku: 'free' }]
			})
		).toEqual({ slug: 'openquok5', launchSku: 'free' });
	});

	it('uses lastSavedEntry when workspace list has no row for the slug yet', () => {
		expect(
			workspaceEntryForLaunchCheckoutCta({
				listingSlug: 'openquok6',
				lastSavedEntry: { slug: 'openquok6', launchSku: 'free' },
				profileEntry: { slug: 'openquok6', launchSku: 'standard' },
				workspaceEntries: []
			})
		).toEqual({ slug: 'openquok6', launchSku: 'free' });
	});

	it('does not use lastSavedEntry when the wizard slug is still empty', () => {
		expect(
			workspaceEntryForLaunchCheckoutCta({
				listingSlug: '',
				lastSavedEntry: { slug: 'openquok5', launchSku: 'standard' },
				profileEntry: { slug: 'openquok5', launchSku: 'standard' }
			})
		).toBeNull();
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