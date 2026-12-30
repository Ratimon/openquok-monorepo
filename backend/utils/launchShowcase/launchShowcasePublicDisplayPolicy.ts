import type { LaunchShowcasePlatform, LaunchShowcasePostRow } from "../../data/types/launchShowcaseTypes";
import { config } from "../../config/GlobalConfig";
import {
    type LaunchShowcaseChartPostDto,
    toLaunchShowcaseChartPostDto,
} from "./launchShowcasePublicPostDto";
import {
    type LaunchShowcasePublicDisplaySettings,
    type LaunchShowcasePublicProductPostDisplayMode,
    platformListIncludes,
} from "./launchShowcasePublicDisplayPolicyParsing";

export type {
    LaunchShowcasePublicDisplaySettings,
    LaunchShowcasePublicProductPostDisplayMode,
} from "./launchShowcasePublicDisplayPolicyParsing";

export {
    DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_DEVELOPMENT,
    DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_PRODUCTION,
    DEFAULT_LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS,
    parseLaunchShowcasePlatformList,
} from "./launchShowcasePublicDisplayPolicyParsing";

function getPublicDisplaySettings(): LaunchShowcasePublicDisplaySettings {
    return (config.launchShowcase as { publicDisplay: LaunchShowcasePublicDisplaySettings })
        .publicDisplay;
}

export function isPlatformChartEligible(platform: LaunchShowcasePlatform): boolean {
    return platformListIncludes(getPublicDisplaySettings().chartEligiblePlatforms, platform);
}

/** Default `on_chart` for a newly imported native post group. */
export function resolveOnChartForPlatform(platform: LaunchShowcasePlatform): boolean {
    return isPlatformChartEligible(platform);
}

export function publicProductPostDisplayMode(
    platform: LaunchShowcasePlatform
): LaunchShowcasePublicProductPostDisplayMode {
    const settings = getPublicDisplaySettings();
    if (platformListIncludes(settings.productEmbedPlatforms, platform)) {
        return "embed";
    }
    return "apiFallback";
}

export function shouldRedactProductCaptionForPublicDisplay(platform: LaunchShowcasePlatform): boolean {
    const settings = getPublicDisplaySettings();
    if (!settings.redactProductCaptionWhenEmbed) return false;
    return publicProductPostDisplayMode(platform) === "embed";
}

function applyPublicChartRedaction(dto: LaunchShowcaseChartPostDto): LaunchShowcaseChartPostDto {
    const settings = getPublicDisplaySettings();
    return {
        ...dto,
        caption: settings.redactPlatformCaptionOnPublicChart ? null : dto.caption,
        previewImageUrl: settings.redactPlatformPreviewImageOnPublicChart ? null : dto.previewImageUrl,
    };
}

export function toLaunchShowcasePublicChartPostDto(
    post: LaunchShowcasePostRow
): LaunchShowcaseChartPostDto {
    return applyPublicChartRedaction(toLaunchShowcaseChartPostDto(post));
}