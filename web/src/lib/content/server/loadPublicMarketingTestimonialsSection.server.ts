import {
	PUBLIC_OPENQUOK_TESTIMONIALS,
	PUBLIC_TESTIMONIALS_SECTION,
	type PublicTestimonialItem
} from '$lib/content/constants/testimonials';
import {
	toPublicTestimonialItemViewModels,
	toPublicTestimonialsSectionViewModel,
	type PublicTestimonialItemViewModel,
	type PublicTestimonialsSectionViewModel
} from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

/** UI props for `PublicTestimonialsSection` (serialized in page `data`). */
export type PublicTestimonialsSectionPageVm = {
	itemsVm: readonly PublicTestimonialItemViewModel[];
	sectionVm: PublicTestimonialsSectionViewModel;
};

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
		itemsVm: toPublicTestimonialItemViewModels(items),
		sectionVm: toPublicTestimonialsSectionViewModel(PUBLIC_TESTIMONIALS_SECTION)
	};
}