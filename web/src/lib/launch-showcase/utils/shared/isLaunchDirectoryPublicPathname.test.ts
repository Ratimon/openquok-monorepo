import { describe, expect, it } from 'vitest';

import { isLaunchDirectoryPublicPathname } from '$lib/launch-showcase/utils/shared/isLaunchDirectoryPublicPathname';

describe('isLaunchDirectoryPublicPathname', () => {
	it('matches launch directory public roots', () => {
		expect(isLaunchDirectoryPublicPathname('/products/openquok')).toBe(true);
		expect(isLaunchDirectoryPublicPathname('/charts')).toBe(true);
		expect(isLaunchDirectoryPublicPathname('/submit')).toBe(true);
		expect(isLaunchDirectoryPublicPathname('/claim/abc')).toBe(true);
	});

	it('does not match marketing landings or catalog surfaces', () => {
		expect(isLaunchDirectoryPublicPathname('/')).toBe(true);
		expect(isLaunchDirectoryPublicPathname('/agents')).toBe(false);
		expect(isLaunchDirectoryPublicPathname('/channels')).toBe(false);
		expect(isLaunchDirectoryPublicPathname('/blog')).toBe(false);
		expect(isLaunchDirectoryPublicPathname('/browser-extension')).toBe(false);
		expect(isLaunchDirectoryPublicPathname('/social-media-management')).toBe(false);
		expect(isLaunchDirectoryPublicPathname('/directory-submission-tool')).toBe(false);
		expect(isLaunchDirectoryPublicPathname('/social-media-posting-api')).toBe(false);
		expect(isLaunchDirectoryPublicPathname('/social-media-scheduling-api')).toBe(false);
	});
});