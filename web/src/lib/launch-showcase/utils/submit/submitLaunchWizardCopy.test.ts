import { describe, expect, it } from 'vitest';

import {
	SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL,
	submitLaunchPrimaryActionLabel,
	submitLaunchStep4ListingActionHint
} from '$lib/launch-showcase/utils/submit/submitLaunchWizardCopy';

describe('submitLaunchWizardCopy', () => {
	it('uses checkout CTA when paid plan is not on the entry yet', () => {
		expect(submitLaunchPrimaryActionLabel('standard', { launchSku: 'free' }, null)).toBe(
			'Continue to checkout'
		);
		expect(submitLaunchPrimaryActionLabel('standard', null, null)).toBe('Continue to checkout');
		expect(submitLaunchStep4ListingActionHint('premium', { launchSku: 'free' }, null)).toMatch(
			/checkout/i
		);
		expect(submitLaunchStep4ListingActionHint('premium', { launchSku: 'free' }, null)).toContain(
			SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL
		);
	});

	it('uses submit CTA when free or entry already has paid SKU', () => {
		expect(submitLaunchPrimaryActionLabel('free', { launchSku: 'free' }, null)).toBe(
			'Submit for review'
		);
		expect(submitLaunchPrimaryActionLabel('standard', { launchSku: 'standard' }, null)).toBe(
			'Submit for review'
		);
	});

	it('step 4 hint explains bundled grant vs checkout', () => {
		const settingsWithStandardGrant = {
			bundledLaunchSku: 'standard' as const,
			bundledLaunchGrantConsumed: false,
			creditBalance: 0,
			extraSlotExpiresAt: null,
			freeLaunchAvailable: true
		};
		expect(
			submitLaunchStep4ListingActionHint('standard', { launchSku: 'free' }, settingsWithStandardGrant)
		).toMatch(/subscription includes/i);
		expect(submitLaunchStep4ListingActionHint('standard', { launchSku: 'standard' }, null)).toMatch(
			/active on this listing/i
		);
	});
});