import { describe, expect, it } from 'vitest';

import { PEERPUSH_OPENQUOK_LISTING_URL } from '$lib/config/constants/organizationWebProfiles';
import { PUBLIC_OPENQUOK_TESTIMONIALS } from '$lib/content/constants/testimonials/publicOpenQuokTestimonials';
import { organizationSchemaId } from '$lib/content/utils/createOrganizationSEOSchema';
import {
	attachOrganizationEntityRefsToSoftwareApplication,
	attachReviewsToProductNode,
	attachReviewsToSoftwareApplicationNode,
	createPublicTestimonialsSEOSchema
} from '$lib/content/utils/createPublicTestimonialsSEOSchema';

const canonical = 'https://www.openquok.com';

describe('createPublicTestimonialsSEOSchema', () => {
	it('emits three Review nodes aligned with PUBLIC_OPENQUOK_TESTIMONIALS', () => {
		const reviews = createPublicTestimonialsSEOSchema({ canonical });

		expect(reviews).toHaveLength(3);
		for (let index = 0; index < reviews.length; index += 1) {
			const item = PUBLIC_OPENQUOK_TESTIMONIALS[index]!;
			const node = reviews[index]!;

			expect(node).toMatchObject({
				'@type': 'Review',
				'@id': `${canonical}#review-${item.id}`,
				reviewBody: item.quote,
				datePublished: item.datePublished,
				url: item.source.reviewUrl
			});
			expect(node).not.toHaveProperty('itemReviewed');
			expect(node.reviewRating).toMatchObject({
				'@type': 'Rating',
				ratingValue: 5,
				bestRating: 5
			});
			expect(node.author).toMatchObject({ '@type': 'Person', name: item.name });
			expect(node.author).not.toHaveProperty('url');
			const publisher = node.publisher as { '@type'?: string; name?: string; sameAs?: string };
			if (item.source.platform === 'linkedin') {
				expect(publisher).toMatchObject({
					'@type': 'Organization',
					name: 'LinkedIn',
					sameAs: 'https://www.linkedin.com/'
				});
			} else {
				expect(publisher).toMatchObject({
					'@type': 'Organization',
					name: 'PeerPush',
					sameAs: PEERPUSH_OPENQUOK_LISTING_URL
				});
			}
		}
	});

	it('sets Person.url when authorProfileUrl is set', () => {
		const profileUrl = 'https://www.linkedin.com/in/example-reviewer';
		const items = [
			{
				...PUBLIC_OPENQUOK_TESTIMONIALS[0]!,
				authorProfileUrl: profileUrl
			}
		];
		const reviews = createPublicTestimonialsSEOSchema({ canonical, items });

		expect(reviews[0]?.author).toMatchObject({
			'@type': 'Person',
			name: items[0]!.name,
			url: profileUrl
		});
	});

	it('omits Person.url when authorProfileUrl is blank', () => {
		const items = [
			{
				...PUBLIC_OPENQUOK_TESTIMONIALS[0]!,
				authorProfileUrl: '   '
			}
		];
		const reviews = createPublicTestimonialsSEOSchema({ canonical, items });
		expect(reviews[0]?.author).not.toHaveProperty('url');
	});

	it('uses page-specific canonical for review @id fragments', () => {
		const marketingCanonical = 'https://www.openquok.com/social-media-management';
		const reviews = createPublicTestimonialsSEOSchema({ canonical: marketingCanonical });
		expect(reviews[0]?.['@id']).toBe(`${marketingCanonical}#review-pichaya-puttekulangkura`);
	});

	it('sets publisher and brand @id to organizationSchemaId', () => {
		const orgId = organizationSchemaId('https://www.openquok.com');
		const base = {
			'@type': 'SoftwareApplication',
			'@id': `${canonical}#software`,
			name: 'OpenQuok'
		} satisfies import('$lib/content/utils/createPublicTestimonialsSEOSchema').SoftwareApplicationWithId;

		const withOrg = attachOrganizationEntityRefsToSoftwareApplication(base, orgId);

		expect(withOrg.publisher).toEqual({ '@id': orgId });
		expect(withOrg.brand).toEqual({ '@id': orgId });
	});

	it('merges aggregateRating and review refs onto Product', () => {
		const base = {
			'@type': 'Product',
			'@id': `${canonical}#product`,
			name: 'OpenQuok'
		} satisfies import('$lib/content/utils/createPublicTestimonialsSEOSchema').ProductWithId;

		const merged = attachReviewsToProductNode(base, PUBLIC_OPENQUOK_TESTIMONIALS, canonical);

		expect(merged.aggregateRating).toMatchObject({
			'@type': 'AggregateRating',
			ratingValue: 5,
			reviewCount: 3,
			bestRating: 5,
			worstRating: 1
		});
		expect(merged.review).toEqual([
			{ '@id': `${canonical}#review-pichaya-puttekulangkura` },
			{ '@id': `${canonical}#review-nadthapon-sukeewadthana` },
			{ '@id': `${canonical}#review-tea-tonight-app` }
		]);
	});

	it('merges aggregateRating and review refs onto SoftwareApplication', () => {
		const base = {
			'@type': 'SoftwareApplication',
			'@id': `${canonical}#software`,
			name: 'OpenQuok'
		} satisfies import('$lib/content/utils/createPublicTestimonialsSEOSchema').SoftwareApplicationWithId;

		const merged = attachReviewsToSoftwareApplicationNode(
			base,
			PUBLIC_OPENQUOK_TESTIMONIALS,
			canonical
		);

		expect(merged.aggregateRating).toMatchObject({
			'@type': 'AggregateRating',
			ratingValue: 5,
			reviewCount: 3,
			bestRating: 5,
			worstRating: 1
		});
		expect(merged.review).toEqual([
			{ '@id': `${canonical}#review-pichaya-puttekulangkura` },
			{ '@id': `${canonical}#review-nadthapon-sukeewadthana` },
			{ '@id': `${canonical}#review-tea-tonight-app` }
		]);
	});

	it('merges organization refs when organizationId is passed to attachReviewsToSoftwareApplicationNode', () => {
		const orgId = organizationSchemaId('https://www.openquok.com');
		const base = {
			'@type': 'SoftwareApplication',
			'@id': `${canonical}#software`,
			name: 'OpenQuok'
		} satisfies import('$lib/content/utils/createPublicTestimonialsSEOSchema').SoftwareApplicationWithId;

		const merged = attachReviewsToSoftwareApplicationNode(
			base,
			PUBLIC_OPENQUOK_TESTIMONIALS,
			canonical,
			orgId
		);

		expect(merged.publisher).toEqual({ '@id': orgId });
		expect(merged.brand).toEqual({ '@id': orgId });
	});
});