import { describe, expect, it } from 'vitest';

import {
	SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT,
	schedulerBillingSubscribePathSegment
} from '$lib/billing/utils/subscriptionFeatureLocks';

describe('subscriptionFeatureLocks', () => {
	it('scheduler subscribe CTAs use billing social tab', () => {
		expect(SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT).toBe('account/billing');
		expect(schedulerBillingSubscribePathSegment()).toBe(SCHEDULER_BILLING_SUBSCRIBE_PATH_SEGMENT);
	});
});