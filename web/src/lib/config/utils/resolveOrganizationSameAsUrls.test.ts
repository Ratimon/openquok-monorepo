import { describe, expect, it } from 'vitest';

import { resolveSocialSameAsUrls } from '$lib/config/constants/config';
import { ORGANIZATION_WEB_PROFILES } from '$lib/config/constants/organizationWebProfiles';

import { resolveOrganizationSameAsUrls } from '$lib/config/utils/resolveOrganizationSameAsUrls';

const LISTING_URLS = ORGANIZATION_WEB_PROFILES.map((profile) => profile.defaultUrl);

describe('resolveOrganizationSameAsUrls', () => {
	it('includes social defaults then listing profile URLs', () => {
		const urls = resolveOrganizationSameAsUrls();
		const social = resolveSocialSameAsUrls();

		expect(urls.length).toBeGreaterThanOrEqual(social.length + LISTING_URLS.length);
		expect(urls.slice(0, social.length)).toEqual(social);

		for (const listing of LISTING_URLS) {
			expect(urls).toContain(listing);
		}
	});

	it('dedupes when a social URL normalizes to the same href as a listing', () => {
		const g2 = LISTING_URLS[0];
		const urls = resolveOrganizationSameAsUrls({
			SOCIAL_LINKS_FACEBOOK: `${g2}/`
		});

		expect(urls.filter((href) => href === g2 || href === `${g2}/`)).toHaveLength(1);
	});

	it('applies marketing overrides only to social URLs, not listings', () => {
		const override = 'https://discord.com/invite/custom-from-test';
		const urls = resolveOrganizationSameAsUrls({
			SOCIAL_LINKS_DISCORD: override
		});

		expect(urls).toContain(override);
		for (const listing of LISTING_URLS) {
			expect(urls).toContain(listing);
		}
	});
});