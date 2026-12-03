import { describe, expect, it } from 'vitest';

import { PUBLIC_OPENQUOK_TESTIMONIALS } from '$lib/content/constants/testimonials/publicOpenQuokTestimonials';
import {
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
			expect(node.itemReviewed).toEqual({ '@id': `${canonical}#software` });
			expect(node.reviewRating).toMatchObject({
				'@type': 'Rating',
				ratingValue: 5,
				bestRating: 5
			});
			expect(node.author).toMatchObject({ '@type': 'Person', name: item.name });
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
					sameAs: 'https://peerpush.com/'
				});
			}
		}
	});

	it('uses page-specific canonical for itemReviewed and review @id fragments', () => {
		const marketingCanonical = 'https://www.openquok.com/social-media-management';
		const reviews = createPublicTestimonialsSEOSchema({ canonical: marketingCanonical });
		expect(reviews[0]?.itemReviewed).toEqual({ '@id': `${marketingCanonical}#software` });
		expect(reviews[0]?.['@id']).toBe(`${marketingCanonical}#review-pichaya-puttekulangkura`);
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
});