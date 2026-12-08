import type {
	AggregateRating,
	Organization,
	Person,
	Product,
	Rating,
	Review,
	SoftwareApplication
} from 'schema-dts';

import { PEERPUSH_OPENQUOK_LISTING_URL } from '$lib/config/constants/organizationWebProfiles';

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
	peerpush: { name: 'PeerPush', sameAs: PEERPUSH_OPENQUOK_LISTING_URL }
};

function buildReviewPublisher(platform: PublicTestimonialSourcePlatform): Organization {
	const meta = PLATFORM_PUBLISHER[platform];
	return {
		'@type': 'Organization',
		name: meta.name,
		sameAs: meta.sameAs
	} satisfies Organization;
}

function buildReviewAuthor(item: PublicTestimonialItem): Person {
	const profileUrl = item.authorProfileUrl?.trim();
	const author: Person = {
		'@type': 'Person',
		name: item.name
	};
	if (profileUrl) {
		author.url = profileUrl;
	}
	return author;
}

export type CreatePublicTestimonialsSEOSchemaParams = {
	/** Page canonical URL (path only, no hash). */
	canonical: string;
	items?: readonly PublicTestimonialItem[];
};

/**
 * JSON-LD `Review` nodes for public landing testimonial sections.
 * Linked from `SoftwareApplication.review` via `@id` only — omit `itemReviewed` on
 * each node to avoid Google Review snippet directional-conflict warnings.
 * @see https://schema.org/Review
 */
export function createPublicTestimonialsSEOSchema(
	params: CreatePublicTestimonialsSEOSchemaParams
): Review[] {
	const { canonical, items = PUBLIC_OPENQUOK_TESTIMONIALS } = params;

	return items.map(
		(item) =>
			({
				'@type': 'Review',
				'@id': `${canonical}#review-${item.id}`,
				author: buildReviewAuthor(item),
				reviewBody: item.quote,
				reviewRating: {
					'@type': 'Rating',
					ratingValue: item.rating,
					bestRating: 5
				} satisfies Rating,
				datePublished: item.datePublished,
				url: item.source.reviewUrl,
				publisher: buildReviewPublisher(item.source.platform)
			}) satisfies Review
	);
}

export type SoftwareApplicationWithId = SoftwareApplication & { '@id'?: string };

export type ProductWithId = Product & { '@id'?: string };

type TestimonialReviewAttachment = {
	aggregateRating: AggregateRating;
	review: Array<{ '@id': string }>;
};

function buildTestimonialReviewAttachment(
	items: readonly PublicTestimonialItem[],
	canonical: string
): TestimonialReviewAttachment {
	const reviewRefs = items.map((item) => ({ '@id': `${canonical}#review-${item.id}` }));
	const ratingSum = items.reduce((sum, item) => sum + item.rating, 0);
	const ratingValue = items.length > 0 ? ratingSum / items.length : 0;

	return {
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

/** `SoftwareApplication` JSON-LD after optional WhoIsFor `audience` merge (marketing landings). */
export type PublicLandingSoftwareApplicationSchemaNode =
	ThingWithSchemaOrgAudience<SoftwareApplicationWithId>;

/** Links `SoftwareApplication` `publisher` and `brand` to the site `Organization` node. */
export function attachOrganizationEntityRefsToSoftwareApplication<
	T extends PublicLandingSoftwareApplicationSchemaNode
>(
	node: T,
	organizationId: string
): T & {
	publisher: { '@id': string };
	brand: { '@id': string };
} {
	return {
		...node,
		publisher: { '@id': organizationId },
		brand: { '@id': organizationId }
	};
}

/** Adds `aggregateRating` and `review` `@id` refs to an existing `SoftwareApplication` node. */
export function attachReviewsToSoftwareApplicationNode(
	existingNode: PublicLandingSoftwareApplicationSchemaNode,
	items: readonly PublicTestimonialItem[],
	canonical: string,
	organizationId?: string
): PublicLandingSoftwareApplicationSchemaNode & {
	aggregateRating: AggregateRating;
	review: Array<{ '@id': string }>;
} {
	const softwareNode = organizationId
		? attachOrganizationEntityRefsToSoftwareApplication(existingNode, organizationId)
		: existingNode;

	return {
		...softwareNode,
		...buildTestimonialReviewAttachment(items, canonical)
	};
}

/** Adds `aggregateRating` and `review` `@id` refs to an existing `Product` node (blog product summary JSON-LD). */
export function attachReviewsToProductNode(
	existingNode: ProductWithId,
	items: readonly PublicTestimonialItem[],
	canonical: string
): ProductWithId & TestimonialReviewAttachment {
	return {
		...existingNode,
		...buildTestimonialReviewAttachment(items, canonical)
	};
}