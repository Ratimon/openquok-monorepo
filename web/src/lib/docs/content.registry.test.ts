import { describe, expect, it } from 'vitest';

import { docSlugsSafeForPrerender, getAllDocs, getDoc, preloadDocsRegistry } from '$lib/docs/content';

describe('docs registry (English)', () => {
	it('loads creating-posts/threads-and-comments for prerender entries', async () => {
		await preloadDocsRegistry();
		const slug = 'creating-posts/threads-and-comments';

		expect(getDoc(slug)).toBeDefined();
		expect(docSlugsSafeForPrerender(getAllDocs().map((d) => d.slug))).toContain(slug);
	});
});