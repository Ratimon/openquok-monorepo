import { describe, expect, it } from 'vitest';

import { prepareLaunchShowcaseProductUpdateRichTextForDisplay } from './prepareLaunchShowcaseProductUpdateRichText';

describe('prepareLaunchShowcaseProductUpdateRichTextForDisplay', () => {
	it('unwraps anchors from HTML-source paste and does not linkify bare URLs', () => {
		const html = prepareLaunchShowcaseProductUpdateRichTextForDisplay(
			'<p>Visit <a href="https://example.com">example.com</a> or https://example.com later.</p>'
		);
		expect(html).not.toMatch(/<a\b/i);
		expect(html).toContain('example.com');
		expect(html).toContain('https://example.com');
	});
});