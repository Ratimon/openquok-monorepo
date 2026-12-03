import type { AggregateRating, Organization, Person, Rating, Review, SoftwareApplication } from 'schema-dts';

import type { ThingWithSchemaOrgAudience } from '$lib/content/utils/createPublicAudienceSEOSchema';

import {
	PUBLIC_OPENQUOK_TESTIMONIALS,
	type PublicTestimonialItem,
	type PublicTestimonialSourcePlatform
} from '$lib/content/constants/testimonials/publicOpenQuokTestimonials';

const PLATFORM_PUBLISHER: Record<
	PublicTestimonialSourcePlatform,
	{ name: string; sameAs: string }
> = {
	linkedin: { name: 'LinkedIn', sameAs: 'https://www.linkedin.com/' },
	peerpush: { name: 'PeerPush', sameAs: 'https://peerpush.com/' }
};

function buildReviewPublisher(platform: PublicTestimonialSourcePlatform): Organization {
	const meta = PLATFORM_PUBLISHER[platform];
	return {
		'@type': 'Organization',
		name: meta.name,
		sameAs: meta.sameAs
	} satisfies Organization;
}

export type CreatePublicTestimonialsSEOSchemaParams = {
	/** Page canonical URL (path only, no hash). */
	canonical: string;
	items?: readonly PublicTestimonialItem[];
};

/**
 * JSON-LD `Review` nodes for public landing testimonial sections.
 * @see https://schema.org/Review
 */
export function createPublicTestimonialsSEOSchema(
	params: CreatePublicTestimonialsSEOSchemaParams
): Review[] {
	const { canonical, items = PUBLIC_OPENQUOK_TESTIMONIALS } = params;
	const softwareId = `${canonical}#software`;

	return items.map(
		(item) =>
			({
				'@type': 'Review',
				'@id': `${canonical}#review-${item.id}`,
				author: {
					'@type': 'Person',
					name: item.name
				} satisfies Person,
				reviewBody: item.quote,
				reviewRating: {
					'@type': 'Rating',
					ratingValue: item.rating,
					bestRating: 5
				} satisfies Rating,
				datePublished: item.datePublished,
				url: item.source.reviewUrl,
				itemReviewed: { '@id': softwareId },
				publisher: buildReviewPublisher(item.source.platform)
			}) satisfies Review
	);
}

export type SoftwareApplicationWithId = SoftwareApplication & { '@id'?: string };

/** `SoftwareApplication` JSON-LD after optional WhoIsFor `audience` merge (marketing landings). */
export type PublicLandingSoftwareApplicationSchemaNode =
	ThingWithSchemaOrgAudience<SoftwareApplicationWithId>;

/** Adds `aggregateRating` and `review` `@id` refs to an existing `SoftwareApplication` node. */
export function attachReviewsToSoftwareApplicationNode(
	existingNode: PublicLandingSoftwareApplicationSchemaNode,
	items: readonly PublicTestimonialItem[],
	canonical: string
): PublicLandingSoftwareApplicationSchemaNode & {
	aggregateRating: AggregateRating;
	review: Array<{ '@id': string }>;
} {
	const reviewRefs = items.map((item) => ({ '@id': `${canonical}#review-${item.id}` }));
	const ratingSum = items.reduce((sum, item) => sum + item.rating, 0);
	const ratingValue = items.length > 0 ? ratingSum / items.length : 0;

	return {
		...existingNode,
		aggregateRating: {
			'@type': 'AggregateRating',
			ratingValue,
			reviewCount: items.length,
			bestRating: 5,
			worstRating: 1
		} satisfies AggregateRating,
		review: reviewRefs
	};
}