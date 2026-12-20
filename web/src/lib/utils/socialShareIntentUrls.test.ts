import { describe, expect, it } from 'vitest';

import { buildSocialShareIntentUrl } from './socialShareIntentUrls';

describe('buildSocialShareIntentUrl', () => {
	const pageUrl = 'https://www.example.test/products/demo';
	const title = 'Demo App';

	it('builds X intent URL', () => {
		expect(buildSocialShareIntentUrl('x', pageUrl, title)).toBe(
			'https://twitter.com/intent/tweet?text=Demo%20App&url=https%3A%2F%2Fwww.example.test%2Fproducts%2Fdemo'
		);
	});

	it('builds Facebook sharer URL', () => {
		expect(buildSocialShareIntentUrl('facebook', pageUrl, title)).toBe(
			'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fwww.example.test%2Fproducts%2Fdemo'
		);
	});

	it('builds LinkedIn share URL', () => {
		expect(buildSocialShareIntentUrl('linkedin', pageUrl, title)).toBe(
			'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fwww.example.test%2Fproducts%2Fdemo'
		);
	});
});