import { describe, expect, it } from 'vitest';

import { PUBLIC_OPENQUOK_TESTIMONIALS } from '$lib/content/constants/testimonials';
import { loadPublicMarketingTestimonialsSection } from '$lib/content/server/loadPublicMarketingTestimonialsSection.server';

describe('loadPublicMarketingTestimonialsSection', () => {
	it('maps the same testimonial rows used for JSON-LD into section view models', () => {
		const loaded = loadPublicMarketingTestimonialsSection();

		expect(loaded.items).toBe(PUBLIC_OPENQUOK_TESTIMONIALS);
		expect(loaded.itemsVm).toHaveLength(PUBLIC_OPENQUOK_TESTIMONIALS.length);
		expect(loaded.itemsVm.map((row) => row.id)).toEqual(PUBLIC_OPENQUOK_TESTIMONIALS.map((row) => row.id));
		expect(loaded.sectionVm.title.length).toBeGreaterThan(0);
	});
});