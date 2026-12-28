import { describe, expect, it } from 'vitest';

import {
	submitForReviewConfirmationCopy,
	submitForReviewConfirmationKind
} from '$lib/launch-showcase/utils/submit/submitLaunchReviewConfirmation';

describe('submitForReviewConfirmationKind', () => {
	it('warns when a paid tier is on file but Free is selected', () => {
		expect(
			submitForReviewConfirmationKind('free', { launchSku: 'standard' }, null)
		).toBe('unused_paid_will_be_wasted');
	});

	it('confirms use of paid on listing when tier matches selection', () => {
		expect(
			submitForReviewConfirmationKind('standard', { launchSku: 'standard' }, null)
		).toBe('use_paid_on_listing');
	});

	it('confirms bundled grant before submit', () => {
		expect(
			submitForReviewConfirmationKind('standard', { launchSku: 'free' }, {
				bundledLaunchSku: 'standard',
				bundledLaunchGrantConsumed: false,
				creditBalance: 0,
				extraSlotExpiresAt: null,
				freeLaunchAvailable: true
			})
		).toBe('use_bundled_grant');
	});

	it('skips modal for free queue without paid credit', () => {
		expect(submitForReviewConfirmationKind('free', { launchSku: 'free' }, null)).toBeNull();
	});
});

describe('submitForReviewConfirmationCopy', () => {
	it('mentions wasted purchase when Free is selected', () => {
		const copy = submitForReviewConfirmationCopy('unused_paid_will_be_wasted', {
			desiredSku: 'free',
			entitledSku: 'standard'
		});
		expect(copy.title).toMatch(/Standard/i);
		expect(copy.description).toMatch(/would not use/i);
	});
});