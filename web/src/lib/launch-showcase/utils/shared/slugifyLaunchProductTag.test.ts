import { describe, expect, it } from 'vitest';

import { slugifyLaunchProductTag } from '$lib/launch-showcase/utils/shared/slugifyLaunchProductTag';

describe('slugifyLaunchProductTag', () => {
	it('slugifies labels like the backend helper', () => {
		expect(slugifyLaunchProductTag('Developer Tools')).toBe('developer-tools');
		expect(slugifyLaunchProductTag('SaaS')).toBe('saas');
		expect(slugifyLaunchProductTag('  social media  ')).toBe('social-media');
	});

	it('returns empty for blank input', () => {
		expect(slugifyLaunchProductTag('')).toBe('');
		expect(slugifyLaunchProductTag('   ')).toBe('');
	});
});