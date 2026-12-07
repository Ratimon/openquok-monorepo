import { getRootPathPublicBuildBacklinks } from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
import { getRootPathPublicPlaybooks } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
import {
	getRootPathPublicCreatorBuildingBlock,
	getRootPathPublicCreatorPlaybook
} from '$lib/area-public/constants/getRootPathPublicCreators';
import { getRootPathPublicAlternativesTarget } from '$lib/area-public/constants/getRootPathPublicAlternatives';
import { getRootPathPublicComparePair } from '$lib/area-public/constants/getRootPathPublicCompare';
import type { CompareProductSlug } from '$lib/content/constants/competitors/types';
import { route } from '$lib/utils/path';

export function absolutePlaybookListingUrl(
	siteUrl: string,
	ownerUsername: string | null | undefined,
	slug: string
): string {
	const owner = ownerUsername?.trim();
	const path = owner
		? route(getRootPathPublicCreatorPlaybook(owner, slug))
		: route(getRootPathPublicPlaybooks());
	return `${siteUrl.replace(/\/$/, '')}${path}`;
}

export function absoluteBuildingBlockListingUrl(
	siteUrl: string,
	ownerUsername: string | null | undefined,
	slug: string
): string {
	const owner = ownerUsername?.trim();
	const path = owner
		? route(getRootPathPublicCreatorBuildingBlock(owner, slug))
		: route(getRootPathPublicBuildingBlocks());
	return `${siteUrl.replace(/\/$/, '')}${path}`;
}

export function absoluteBuildBacklinksSiteUrl(siteUrl: string, siteSlug: string): string {
	const path = route(`${getRootPathPublicBuildBacklinks()}/${encodeURIComponent(siteSlug)}`);
	return `${siteUrl.replace(/\/$/, '')}${path}`;
}

export function absoluteComparePairUrl(
	siteUrl: string,
	productA: CompareProductSlug,
	productB: CompareProductSlug
): string {
	const path = route(getRootPathPublicComparePair(productA, productB));
	return `${siteUrl.replace(/\/$/, '')}${path}`;
}

export function absoluteAlternativesTargetUrl(siteUrl: string, targetSlug: string): string {
	const path = route(getRootPathPublicAlternativesTarget(targetSlug));
	return `${siteUrl.replace(/\/$/, '')}${path}`;
}