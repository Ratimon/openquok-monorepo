import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { PUBLIC_OPENQUOK_TESTIMONIALS } from '$lib/content/constants/testimonials/publicOpenQuokTestimonials';

const webStaticRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../../../static');

describe('PUBLIC_OPENQUOK_TESTIMONIALS', () => {
	it('ships three verified reviews with stable ids and ISO dates', () => {
		expect(PUBLIC_OPENQUOK_TESTIMONIALS).toHaveLength(3);
		const ids = PUBLIC_OPENQUOK_TESTIMONIALS.map((item) => item.id);
		expect(new Set(ids).size).toBe(3);
		for (const item of PUBLIC_OPENQUOK_TESTIMONIALS) {
			expect(item.rating).toBe(5);
			expect(item.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(item.source.reviewUrl).toMatch(/^https:\/\//);
			expect(item.quote.length).toBeGreaterThan(10);
		}
		expect(PUBLIC_OPENQUOK_TESTIMONIALS.filter((i) => i.source.platform === 'linkedin')).toHaveLength(2);
		expect(PUBLIC_OPENQUOK_TESTIMONIALS.filter((i) => i.source.platform === 'peerpush')).toHaveLength(1);
	});

	it('wires avatarSrc to files under web/static/testimonials', () => {
		for (const item of PUBLIC_OPENQUOK_TESTIMONIALS) {
			expect(item.avatarSrc).toMatch(/^\/testimonials\/[a-z0-9-]+\.webp$/);
			const diskPath = join(webStaticRoot, item.avatarSrc!.slice('/'.length));
			expect(existsSync(diskPath), `missing avatar for ${item.id}: ${diskPath}`).toBe(true);
		}
	});
});