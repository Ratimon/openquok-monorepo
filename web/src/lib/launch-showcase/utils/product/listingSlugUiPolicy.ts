import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';
import { formatLaunchProductPublicUrlPreview } from '$lib/launch-showcase/utils/format/formatLaunchProductPublicUrlPreview';

/** Workspace has a chart listing row with a public `/products/…` slug. */
export function hasLaunchChartListing(publicListingSlug: string | null | undefined): boolean {
	return Boolean(publicListingSlug?.trim());
}

/**
 * Public URL preview for the product profile composer.
 * When a chart listing exists, only `publicListingSlug` is shown — never the name-derived directory slug.
 */
export function resolveLaunchProductPublicUrlPreview(options: {
	publicListingSlug?: string | null;
	directoryFormSlug?: string | null;
}): string | null {
	const { publicListingSlug, directoryFormSlug } = options;
	if (hasLaunchChartListing(publicListingSlug)) {
		return formatLaunchProductPublicUrlPreview(publicListingSlug);
	}
	return formatLaunchProductPublicUrlPreview(directoryFormSlug);
}

/**
 * Public chart URL cannot be changed from core details when the listing is approved or queued.
 */
export function isLaunchListingPublicUrlLocked(
	publicListingSlug: string | null | undefined,
	listingEntryStatus: LaunchShowcaseEntryStatus | null | undefined
): boolean {
	if (!hasLaunchChartListing(publicListingSlug)) {
		return false;
	}
	return listingEntryStatus === 'approved' || listingEntryStatus === 'queued';
}