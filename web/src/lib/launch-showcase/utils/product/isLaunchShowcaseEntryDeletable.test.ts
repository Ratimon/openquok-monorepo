import { describe, expect, it } from 'vitest';

import { isLaunchShowcaseEntryDeletable } from '$lib/launch-showcase/utils/product/isLaunchShowcaseEntryDeletable';

describe('isLaunchShowcaseEntryDeletable', () => {
	it('allows draft, queued, rejected, and unpublished listings', () => {
		expect(isLaunchShowcaseEntryDeletable('draft')).toBe(true);
		expect(isLaunchShowcaseEntryDeletable('queued')).toBe(true);
		expect(isLaunchShowcaseEntryDeletable('rejected')).toBe(true);
		expect(isLaunchShowcaseEntryDeletable('unpublished')).toBe(true);
	});

	it('blocks approved (live) listings', () => {
		expect(isLaunchShowcaseEntryDeletable('approved')).toBe(false);
	});
});