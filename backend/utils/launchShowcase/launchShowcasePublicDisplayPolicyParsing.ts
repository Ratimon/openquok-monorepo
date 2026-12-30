import type { LaunchShowcasePlatform } from "../../data/types/launchShowcaseTypes";

const KNOWN_PLATFORMS: readonly LaunchShowcasePlatform[] = [
    "x",
    "youtube",
    "facebook",
    "instagram",
    "threads",
    "tiktok",
] as const;

const KNOWN_PLATFORM_SET = new Set<LaunchShowcasePlatform>(KNOWN_PLATFORMS);

export type LaunchShowcasePublicDisplaySettings = {
    /** Platforms whose new post groups may default `on_chart: true`. */
    chartEligiblePlatforms: readonly LaunchShowcasePlatform[];
    redactPlatformCaptionOnPublicChart: boolean;
    redactPlatformPreviewImageOnPublicChart: boolean;
    /** Platforms that use official embed UI on the public product page. */
    productEmbedPlatforms: readonly LaunchShowcasePlatform[];
    redactProductCaptionWhenEmbed: boolean;
};

export type LaunchShowcasePublicProductPostDisplayMode = "embed" | "apiFallback";

/** Default CSV when `LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS` is unset. */
export const DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_PRODUCTION = "x,youtube";

export const DEFAULT_LAUNCH_SHOWCASE_PUBLIC_CHART_ELIGIBLE_PLATFORMS_DEVELOPMENT =
    "x,youtube,facebook,instagram,threads,tiktok";

export const DEFAULT_LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS =
    "instagram,facebook,threads";

/**
 * Parses a comma-separated platform list; unknown tokens are dropped.
 */
export function parseLaunchShowcasePlatformList(csv: string): LaunchShowcasePlatform[] {
    const seen = new Set<LaunchShowcasePlatform>();
    const out: LaunchShowcasePlatform[] = [];
    for (const part of csv.split(",")) {
        const token = part.trim().toLowerCase();
        if (!token) continue;
        const platform = token as LaunchShowcasePlatform;
        if (!KNOWN_PLATFORM_SET.has(platform) || seen.has(platform)) continue;
        seen.add(platform);
        out.push(platform);
    }
    return out;
}

export function platformListIncludes(
    platforms: readonly LaunchShowcasePlatform[],
    platform: LaunchShowcasePlatform
): boolean {
    return platforms.includes(platform);
}