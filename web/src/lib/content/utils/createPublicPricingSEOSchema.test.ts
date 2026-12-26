import { describe, expect, it } from 'vitest';

import { PUBLIC_SELF_HOST_PRICING_FOOTNOTE_CONFIG } from '$lib/content/constants/marketing/self-hosting-landing';
import {
	createPublicPaidPlanOffers,
	createPublicPricingOffers,
	createPublicPricingSectionSEOSchema,
	createPublicSelfHostPricingOffer
} from '$lib/content/utils/createPublicPricingSEOSchema';

describe('createPublicPricingSEOSchema', () => {
	const pageUrl = 'https://www.openquok.com/social-media-posting-api';

	it('builds paid plan offers from the public pricing presenter', () => {
		const offers = createPublicPaidPlanOffers({ pageUrl });

		expect(offers.length).toBeGreaterThanOrEqual(4);
		expect(offers[0]).toMatchObject({
			'@type': 'Offer',
			category: 'subscription',
			priceCurrency: 'USD'
		});
		expect(offers[0]?.itemOffered).toMatchObject({
			'@type': 'SoftwareApplication',
			applicationCategory: 'BusinessApplication'
		});
	});

	it('tags directory offers and narrows featureList to directory product line', () => {
		const directoryOffers = createPublicPaidPlanOffers({
			pageUrl: 'https://www.openquok.com/pricing/directory',
			productLine: 'directory',
			applicationName: 'OpenQuok'
		});

		expect(directoryOffers[0]).toMatchObject({
			category: 'directory-launch'
		});
		expect(String(directoryOffers[0]?.itemOffered?.name)).toContain('Directory Launch');
		const socialOffers = createPublicPaidPlanOffers({
			pageUrl: 'https://www.openquok.com/pricing/social-scheduler',
			productLine: 'social'
		});
		expect(socialOffers[0]).toMatchObject({ category: 'social-scheduler' });
	});

	it('includes the self-host $0 offer from footnote config', () => {
		const offer = createPublicSelfHostPricingOffer({
			pageUrl,
			origin: 'https://www.openquok.com'
		});

		expect(offer).toMatchObject({
			'@type': 'Offer',
			name: PUBLIC_SELF_HOST_PRICING_FOOTNOTE_CONFIG.headline,
			description: PUBLIC_SELF_HOST_PRICING_FOOTNOTE_CONFIG.body,
			price: '0',
			priceCurrency: 'USD',
			category: 'self-host'
		});
		expect(String(offer.url)).toContain('/self-hosting');
	});

	it('merges paid tiers and self-host into one offers list', () => {
		const offers = createPublicPricingOffers({ pageUrl, origin: 'https://www.openquok.com' });

		expect(offers).toHaveLength(createPublicPaidPlanOffers({ pageUrl }).length + 1);
		expect(offers.at(-1)?.price).toBe('0');
	});

	it('tags launchpad one-time offers separately from subscriptions', () => {
		const launchOffers = createPublicPaidPlanOffers({
			pageUrl: 'https://www.openquok.com/pricing/launchpad',
			cadence: 'ONE_TIME',
			productLine: 'launchpad'
		});

		expect(launchOffers).toHaveLength(3);
		expect(launchOffers[0]).toMatchObject({
			category: 'launchpad',
			priceCurrency: 'USD'
		});
		expect(String(launchOffers[1]?.itemOffered?.name)).toContain('Launchpad');
		expect(launchOffers[1]?.price).toBe(19);
	});

	it('emits a WebPage node at #pricing for marketing landing sections', () => {
		const node = createPublicPricingSectionSEOSchema({
			pageUrl,
			origin: 'https://www.openquok.com'
		});

		expect(node).toMatchObject({
			'@type': 'WebPage',
			'@id': `${pageUrl}#pricing`,
			url: `${pageUrl}#pricing`
		});
		expect(Array.isArray(node.offers)).toBe(true);
		expect(node.offers?.length).toBeGreaterThanOrEqual(5);
	});
});
