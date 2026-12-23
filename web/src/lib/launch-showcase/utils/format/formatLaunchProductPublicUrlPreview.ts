import { getRootPathPublicProductDetail } from '$lib/area-public/constants/getRootPathPublicProducts';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { route, url } from '$lib/utils/path';

function publicSiteHostLabel(): string {
	const raw = String(CONFIG_SCHEMA_COMPANY.URL.default ?? 'https://openquok.com');
	try {
		const parsed = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
		return parsed.host.replace(/^www\./, '');
	} catch {
		return 'openquok.com';
	}
}

/** Uneed-style label for the live chart product URL, e.g. `openquok.com/products/acme`. */
export function formatLaunchProductPublicUrlPreview(listingSlug: string | null | undefined): string | null {
	const slug = listingSlug?.trim();
	if (!slug) return null;
	const path = url(route(getRootPathPublicProductDetail(slug)));
	return `${publicSiteHostLabel()}${path}`;
}