import type { IconName } from '$data/icons';

import {
	socialChartPlatformIconName,
	socialChartPlatformLabel
} from '$lib/launch-showcase/utils/chart/platforms';
import type {
	LaunchShowcaseChartPostViewModel,
	LaunchShowcasePlatformFilter
} from '$lib/launch-showcase/launch-showcase.types';

export type LaunchShowcaseLeadPostPreviewSource = {
	leadPost: LaunchShowcaseChartPostViewModel | null;
	businessName: string;
	listingSlug: string;
};

export type LaunchShowcaseLeadPostPreviewViewModel = {
	titleText: string;
	captionText: string;
	platformLabel: string | null;
	platformIconName: IconName | null;
};

export function resolveLaunchShowcaseLeadPostPlatformLabel(
	platform: LaunchShowcasePlatformFilter | null | undefined
): string | null {
	return socialChartPlatformLabel(platform);
}

export function resolveLaunchShowcaseLeadPostPlatformIconName(
	platform: LaunchShowcasePlatformFilter | null | undefined
): IconName | null {
	return socialChartPlatformIconName(platform);
}

export function buildLaunchShowcaseLeadPostPreview(
	source: LaunchShowcaseLeadPostPreviewSource
): LaunchShowcaseLeadPostPreviewViewModel {
	const titleText =
		source.leadPost?.title?.trim() || source.businessName || source.listingSlug;
	const captionText = source.leadPost?.caption?.trim() ?? '';
	const platform = source.leadPost?.platform;
	const platformLabel = resolveLaunchShowcaseLeadPostPlatformLabel(platform);
	const platformIconName = resolveLaunchShowcaseLeadPostPlatformIconName(platform);

	return { titleText, captionText, platformLabel, platformIconName };
}