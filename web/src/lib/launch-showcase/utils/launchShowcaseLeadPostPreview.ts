import { SOCIAL_CHART_PLATFORM_OPTIONS } from '$lib/launch-showcase/constants/socialChartPlatforms';
import type {
	LaunchShowcaseChartPostVm,
	LaunchShowcasePlatformFilter
} from '$lib/launch-showcase/launch-showcase.types';

export type LaunchShowcaseLeadPostPreviewSource = {
	leadPost: LaunchShowcaseChartPostVm | null;
	businessName: string;
	listingSlug: string;
};

export type LaunchShowcaseLeadPostPreviewVm = {
	titleText: string;
	captionText: string;
	platformLabel: string | null;
};

export function resolveLaunchShowcaseLeadPostPlatformLabel(
	platform: LaunchShowcasePlatformFilter | null | undefined
): string | null {
	if (!platform) return null;
	return SOCIAL_CHART_PLATFORM_OPTIONS.find((option) => option.id === platform)?.label ?? null;
}

export function buildLaunchShowcaseLeadPostPreview(
	source: LaunchShowcaseLeadPostPreviewSource
): LaunchShowcaseLeadPostPreviewVm {
	const titleText =
		source.leadPost?.title?.trim() || source.businessName || source.listingSlug;
	const captionText = source.leadPost?.caption?.trim() ?? '';
	const platformLabel = resolveLaunchShowcaseLeadPostPlatformLabel(source.leadPost?.platform);

	return { titleText, captionText, platformLabel };
}