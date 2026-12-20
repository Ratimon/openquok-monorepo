import { describe, expect, it } from 'vitest';

import { formatLaunchProductPublicUrlPreview } from './formatLaunchProductPublicUrlPreview';

describe('formatLaunchProductPublicUrlPreview', () => {
	it('builds host + /products/{slug} without www', () => {
		expect(formatLaunchProductPublicUrlPreview('openquok')).toBe('openquok.com/products/openquok');
	});

	it('returns null for empty slug', () => {
		expect(formatLaunchProductPublicUrlPreview('')).toBeNull();
		expect(formatLaunchProductPublicUrlPreview('   ')).toBeNull();
		expect(formatLaunchProductPublicUrlPreview(null)).toBeNull();
	});
});