import { describe, expect, it } from 'vitest';

import { buildBestTimeToPostFaqSection } from '$lib/content/constants/channels/tools/best-time-to-post/faq';
import { getBestTimeChannelBySlug } from '$lib/content/constants/channels/tools/best-time-to-post/general';

describe('best-time-to-post X content override', () => {
	it('merges CTR meta title without No Sign Up and keeps channel keywords', () => {
		const config = getBestTimeChannelBySlug('x');
		expect(config).toBeDefined();
		expect(config?.metaTitle).toContain('2026');
		expect(config?.metaTitle).toContain('Free Test Plan');
		expect(config?.metaTitle).not.toContain('No Sign Up');
		expect(config?.keywords.length).toBeGreaterThan(0);
		expect(config?.keywords.some((k) => k.toLowerCase().includes('x'))).toBe(true);
		expect(config?.seoIntro?.highlights?.length).toBe(3);
		expect(config?.seoIntro?.paragraphs?.length).toBe(2);
		expect(config?.seoIntro?.paragraphs?.[0]).toMatch(/Tuesday through Thursday/i);
		expect(config?.seoIntro?.paragraphs?.[1]).toMatch(/shortlist|controlled test/i);
		expect(config?.seoIntro?.benchmarkTableRows?.length).toBe(7);
	});

	it('includes X timing FAQs before appended hub items', () => {
		const section = buildBestTimeToPostFaqSection('x', 'X');
		const titles = section.faqItems.map((item) => item.title);
		expect(titles).toContain('What are good times to post on X in 2026?');

		const timingItem = section.faqItems.find(
			(item) => item.title === 'What are good times to post on X in 2026?'
		);
		expect(timingItem?.description).toContain('<table>');
		expect(timingItem?.description).toMatch(/not your personal peak/i);

		const sourcesItem = section.faqItems.find(
			(item) => item.title === 'Where do the suggested clock times come from?'
		);
		expect(sourcesItem?.description).toMatch(/Tuesday through Thursday/i);
		expect(sourcesItem?.description).toMatch(/morning versus afternoon/i);
		expect(sourcesItem?.description).toMatch(/Weekend rows are optional/i);
		expect(sourcesItem?.description).toContain('benchmarkSlots.ts');

		expect(titles).toContain('What is the best day to post on X?');
		expect(titles).toContain('Why do some X timing guides say morning and others say afternoon?');
		expect(titles).toContain('Is Friday or the weekend a good time to post on X?');
		expect(titles).toContain('What time zone should I use for X?');
		expect(titles).toContain('Does being online right after I post on X matter?');
		expect(titles).toContain('How did OpenQuok choose these X times?');
	});
});