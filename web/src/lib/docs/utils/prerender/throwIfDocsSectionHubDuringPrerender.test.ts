import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/environment', () => ({
	building: true
}));

import { throwIfDocsSectionHubDuringPrerender } from './throwIfDocsSectionHubDuringPrerender';

describe('throwIfDocsSectionHubDuringPrerender', () => {
	it('throws 404 for section hub slugs during prerender builds', async () => {
		const { preloadDocsRegistry } = await import('$lib/docs/content');
		await preloadDocsRegistry();

		expect(() => throwIfDocsSectionHubDuringPrerender('creating-posts')).toThrowError(
			expect.objectContaining({ status: 404 })
		);
	});

	it('does not throw for nested leaves under that section', async () => {
		const { preloadDocsRegistry } = await import('$lib/docs/content');
		await preloadDocsRegistry();

		expect(() =>
			throwIfDocsSectionHubDuringPrerender('creating-posts/threads-and-comments')
		).not.toThrow();
	});
});