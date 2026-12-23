import { describe, expect, it } from 'vitest';

import { stripLinksFromRichHtml } from './stripLinksFromRichHtml';

describe('stripLinksFromRichHtml', () => {
	it('unwraps anchors and keeps inner text', () => {
		expect(stripLinksFromRichHtml('<p>See <a href="https://example.com">docs</a> today.</p>')).toBe(
			'<p>See docs today.</p>'
		);
	});

	it('handles nested markup inside anchors', () => {
		expect(stripLinksFromRichHtml('<a href="/x"><strong>Bold</strong></a>')).toBe('<strong>Bold</strong>');
	});

	it('removes orphan opening anchor tags', () => {
		expect(stripLinksFromRichHtml('<p>Hi <a href="https://x.test">there')).toBe('<p>Hi there');
	});
});