import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';
import { route } from '$lib/utils/path';

export function isLaunchShowcaseListingPublic(status: LaunchShowcaseEntryStatus): boolean {
	return status === 'approved';
}

export function buildLiveProductHref(slug: string): string {
	return route(`${getRootPathPublicProducts()}/${slug}`);
}

export function buildOwnerProductPreviewHref(slug: string, organizationId: string): string {
	const params = new URLSearchParams({ organizationId });
	return `${buildLiveProductHref(slug)}?${params.toString()}`;
}