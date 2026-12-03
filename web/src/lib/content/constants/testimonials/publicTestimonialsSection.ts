/** Section chrome for `PublicTestimonialsSection` on `/` and marketing landings. */

export type PublicTestimonialsSectionChrome = {
	subtitle: string;
	title: string;
	description: string;
};

/** ASD-STE100 copy shared across home, social-autopilot, and directory-submission landings. */
export const PUBLIC_TESTIMONIALS_SECTION: PublicTestimonialsSectionChrome = {
	subtitle: 'Verified reviews',
	title: 'User reviews for AI social media scheduling',
	description:
		'See how teams schedule posts, connect agents, and publish across channels in OpenQuok. Each card links to the full public review.'
};