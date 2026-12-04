import { describe, expect, it } from 'vitest';

import { buildCompareDetailSocialFaqItems } from '$lib/content/constants/faq/buildCompareDetailFaqItems';
import { publicFaqHref } from '$lib/content/utils/publicFaqLinks';

describe('buildCompareDetailSocialFaqItems', () => {
	it('cross-links Postiz cluster pages on OpenQuok vs Postiz', () => {
		const items = buildCompareDetailSocialFaqItems('openquok', 'postiz');
		const lead = items[0];

		expect(lead?.title).toContain('OpenQuok vs Postiz');
		expect(lead?.description).toContain(publicFaqHref.compareMixpostPostiz);
		expect(lead?.description).toContain(publicFaqHref.comparePostizPostBridge);
		expect(lead?.description).toContain('/alternatives/postiz');
		expect(lead?.description).toContain(publicFaqHref.blogOpenquokVsPostiz);
	});

	it('cross-links OpenQuok vs Postiz and sibling peers on Mixpost vs Postiz', () => {
		const items = buildCompareDetailSocialFaqItems('mixpost', 'postiz');
		const lead = items[0];

		expect(lead?.title).toContain('Mixpost');
		expect(lead?.title).toContain('Postiz');
		expect(lead?.description).toContain(publicFaqHref.compareOpenquokPostiz);
		expect(lead?.description).toContain('/alternatives/postiz');
		expect(lead?.description).toContain(publicFaqHref.comparePostizPostBridge);
	});

	it('cross-links OpenQuok vs Postiz and Mixpost vs Postiz on Post Bridge vs Postiz', () => {
		const items = buildCompareDetailSocialFaqItems('post-bridge', 'postiz');
		const lead = items[0];

		expect(lead?.title).toContain('Postiz');
		expect(lead?.description).toContain(publicFaqHref.compareOpenquokPostiz);
		expect(lead?.description).toContain('/alternatives/postiz');
		expect(lead?.description).toContain(publicFaqHref.compareMixpostPostiz);
	});

	it('prepends industry FAQs about the competitor on OpenQuok vs Hootsuite', () => {
		const items = buildCompareDetailSocialFaqItems('openquok', 'hootsuite');
		const titles = items.map((item) => item.title);

		expect(titles).toContain('Is Hootsuite worth it?');
		expect(titles).toContain('How do I cancel Hootsuite?');
	});

	it('does not add industry FAQs on Buffer vs Hootsuite peer pair', () => {
		const items = buildCompareDetailSocialFaqItems('buffer', 'hootsuite');
		const titles = items.map((item) => item.title);

		expect(titles).not.toContain('Is Hootsuite worth it?');
		expect(titles).not.toContain('Is Buffer worth it?');
	});
});