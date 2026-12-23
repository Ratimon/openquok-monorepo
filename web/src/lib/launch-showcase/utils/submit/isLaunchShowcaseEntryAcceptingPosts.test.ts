import { describe, expect, it } from 'vitest';

import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';

describe('isLaunchShowcaseEntryAcceptingPosts', () => {
	it('allows draft, queued, rejected, and approved listings', () => {
		expect(isLaunchShowcaseEntryAcceptingPosts('draft')).toBe(true);
		expect(isLaunchShowcaseEntryAcceptingPosts('queued')).toBe(true);
		expect(isLaunchShowcaseEntryAcceptingPosts('rejected')).toBe(true);
		expect(isLaunchShowcaseEntryAcceptingPosts('approved')).toBe(true);
	});

	it('disallows unpublished listings', () => {
		expect(isLaunchShowcaseEntryAcceptingPosts('unpublished')).toBe(false);
	});
});