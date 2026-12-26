import type { PublicFaqItem } from '$lib/content/constants/faq';

export type PublicPricingFaqSection = {
	/** Stable in-page anchor (e.g. `pricing-faq-launchpad`). */
	anchorId: string;
	faqSubtitle: string;
	faqTitle: string;
	faqDescription: string;
	faqItems: readonly PublicFaqItem[];
};