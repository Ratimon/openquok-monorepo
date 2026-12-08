import {
	PUBLIC_OPENQUOK_TESTIMONIALS,
	PUBLIC_TESTIMONIALS_SECTION
} from '$lib/content/constants/testimonials';
import {
	toPublicTestimonialItemViewModels,
	toPublicTestimonialsSectionViewModel,
	type PublicTestimonialItemViewModel,
	type PublicTestimonialsSectionViewModel
} from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

/** UI props for `PublicTestimonialsSection` (marketing landings and blog product SEO blocks). */
export type PublicTestimonialsSectionPageVm = {
	itemsVm: readonly PublicTestimonialItemViewModel[];
	sectionVm: PublicTestimonialsSectionViewModel;
};

/** Sitewide verified quotes — same rows as `PUBLIC_OPENQUOK_TESTIMONIALS` / JSON-LD `Review` nodes. */
export function buildPublicMarketingTestimonialsSectionPageVm(): PublicTestimonialsSectionPageVm {
	return {
		itemsVm: toPublicTestimonialItemViewModels(PUBLIC_OPENQUOK_TESTIMONIALS),
		sectionVm: toPublicTestimonialsSectionViewModel(PUBLIC_TESTIMONIALS_SECTION)
	};
}