import { describe, expect, it } from 'vitest';

import {
	launchShowcaseReviewWaitLabel,
	launchShowcaseSubmittedToastMessage
} from '$lib/launch-showcase/utils/format/launchShowcaseReviewWaitLabel';

describe('launchShowcaseReviewWaitLabel', () => {
	it('uses longer queue copy for free plan', () => {
		expect(launchShowcaseReviewWaitLabel('free')).toBe('1–2 weeks');
		expect(launchShowcaseSubmittedToastMessage('free')).toMatch(/1–2 weeks/);
	});

	it('uses shorter SLA copy for paid plans', () => {
		expect(launchShowcaseReviewWaitLabel('standard')).toBe('1–2 days');
		expect(launchShowcaseSubmittedToastMessage('premium')).toMatch(/1–2 days/);
	});
});