import type { PublicTestimonialItem } from '$lib/content/constants/testimonials';
import { PUBLIC_OPENQUOK_TESTIMONIALS } from '$lib/content/constants/testimonials';
import {
	buildPublicMarketingTestimonialsSectionPageVm,
	type PublicTestimonialsSectionPageVm
} from '$lib/content/utils/buildPublicMarketingTestimonialsSectionPageVm';

export type { PublicTestimonialsSectionPageVm };

type LoadPublicMarketingTestimonialsSectionResult = {
	/** Source rows for JSON-LD on this request. */
	items: readonly PublicTestimonialItem[];
} & PublicTestimonialsSectionPageVm;

/**
 * Shared marketing testimonials for `/`, directory launch, and social scheduler landings.
 * Keeps JSON-LD `Review` nodes and the testimonials section on the same item list.
 */
export function loadPublicMarketingTestimonialsSection(): LoadPublicMarketingTestimonialsSectionResult {
	const items = PUBLIC_OPENQUOK_TESTIMONIALS;
	return {
		items,
		...buildPublicMarketingTestimonialsSectionPageVm()
	};
}