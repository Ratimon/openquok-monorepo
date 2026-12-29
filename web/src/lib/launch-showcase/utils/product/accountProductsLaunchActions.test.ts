import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseWorkspaceSettingsViewModel } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import {
	DEFAULT_SUBMIT_LAUNCH_SKU,
	accountLaunchCheckoutHref,
	isLaunchListingResumable,
	isSubmitWizardEntryResumable,
	listingNeedsLaunchCheckout,
	submitWizardResumeSearchParams
} from '$lib/launch-showcase/utils/product/accountProductsLaunchActions';

describe('accountProductsLaunchActions', () => {
	it('marks draft and rejected as resumable', () => {
		expect(isLaunchListingResumable('draft')).toBe(true);
		expect(isLaunchListingResumable('rejected')).toBe(true);
		expect(isLaunchListingResumable('approved')).toBe(false);
		expect(isLaunchListingResumable('queued')).toBe(false);
	});

	it('allows submit wizard query resume for queued listings (slug edit on step 4)', () => {
		expect(isSubmitWizardEntryResumable('draft')).toBe(true);
		expect(isSubmitWizardEntryResumable('rejected')).toBe(true);
		expect(isSubmitWizardEntryResumable('queued')).toBe(true);
		expect(isSubmitWizardEntryResumable('approved')).toBe(false);
	});

	it('builds wizard resume query with entryId', () => {
		expect(submitWizardResumeSearchParams({ entryId: 'abc' })).toBe('entryId=abc');
	});

	it('needs checkout for unpaid standard on draft entries', () => {
		expect(
			listingNeedsLaunchCheckout(
				{ status: 'draft', launchSku: 'free', targetLaunchSku: 'standard' },
				null
			)
		).toBe(true);
	});

	it('skips checkout when entry already has standard', () => {
		expect(
			listingNeedsLaunchCheckout(
				{ status: 'draft', launchSku: 'standard', targetLaunchSku: 'standard' },
				null
			)
		).toBe(false);
	});

	it('skips checkout when bundled grant applies', () => {
		const settings = {
			bundledLaunchSku: 'standard',
			bundledLaunchGrantConsumed: false
		} as LaunchShowcaseWorkspaceSettingsViewModel;
		expect(
			listingNeedsLaunchCheckout(
				{ status: 'draft', launchSku: 'free', targetLaunchSku: 'standard' },
				settings
			)
		).toBe(false);
	});

	it('links checkout to billing launches with entryId', () => {
		expect(accountLaunchCheckoutHref('entry-1')).toContain('entryId=entry-1');
	});
});