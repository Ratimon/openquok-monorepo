import { resolveSocialSameAsUrls } from '$lib/config/constants/config';
import {
	getOrganizationWebProfileUrl,
	ORGANIZATION_WEB_PROFILES
} from '$lib/config/constants/organizationWebProfiles';
import { normalizeHrefForCompare } from '$lib/utils/externalLinkRel';

/**
 * Organization `sameAs`: configured social profiles first, then listing/review URLs from
 * {@link ORGANIZATION_WEB_PROFILES}. Deduplicates by normalized URL (trailing slash, hash).
 */
export function resolveOrganizationSameAsUrls(
	marketingConfig?: Record<string, string> | null
): string[] {
	const candidates = [
		...resolveSocialSameAsUrls(marketingConfig),
		...ORGANIZATION_WEB_PROFILES.map(getOrganizationWebProfileUrl).filter(Boolean)
	];

	const seen = new Set<string>();
	const urls: string[] = [];

	for (const href of candidates) {
		const key = normalizeHrefForCompare(href);
		if (!key || seen.has(key)) continue;
		seen.add(key);
		urls.push(href);
	}

	return urls;
}