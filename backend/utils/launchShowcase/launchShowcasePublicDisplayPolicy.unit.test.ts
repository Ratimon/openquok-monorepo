import { config } from "../../config/GlobalConfig";
import type { LaunchShowcasePostRow } from "../../data/types/launchShowcaseTypes";
import type { LaunchShowcasePublicDisplaySettings } from "./launchShowcasePublicDisplayPolicyParsing";
import { parseLaunchShowcasePlatformList } from "./launchShowcasePublicDisplayPolicyParsing";
import {
    isPlatformChartEligible,
    publicProductPostDisplayMode,
    resolveOnChartForPlatform,
    shouldRedactProductCaptionForPublicDisplay,
    toLaunchShowcasePublicChartPostDto,
} from "./launchShowcasePublicDisplayPolicy";

jest.mock("../../repositories/MediaRepository", () => ({
    publicUrlForObjectKey: jest.fn((key: string) => `https://cdn.example.test/${key}`),
}));

type LaunchShowcaseConfigSlice = {
    publicDisplay: LaunchShowcasePublicDisplaySettings;
};

const launchShowcaseConfig = config.launchShowcase as LaunchShowcaseConfigSlice;

const originalPublicDisplay = { ...launchShowcaseConfig.publicDisplay };

function setPublicDisplay(settings: LaunchShowcasePublicDisplaySettings): void {
    launchShowcaseConfig.publicDisplay = settings;
}

function basePost(overrides: Partial<LaunchShowcasePostRow> = {}): LaunchShowcasePostRow {
    return {
        id: "post-1",
        post_group_id: "group-1",
        integration_id: "int-1",
        external_id: "ext-1",
        post_id: null,
        source: "native",
        media_kind: "image",
        platform: "instagram",
        title: "Launch",
        caption: "API caption",
        post_url: "https://www.instagram.com/p/abc/",
        published_at: "2026-01-01T00:00:00.000Z",
        preview_storage_key: "launch-showcase/org-1/post-1/preview.webp",
        ...overrides,
    };
}

afterEach(() => {
    setPublicDisplay({ ...originalPublicDisplay });
});

describe("parseLaunchShowcasePlatformList", () => {
    it("parses, trims, lowercases, and deduplicates platforms", () => {
        expect(parseLaunchShowcasePlatformList(" X , youtube , X ")).toEqual(["x", "youtube"]);
    });

    it("drops unknown tokens", () => {
        expect(parseLaunchShowcasePlatformList("x,not-a-network,youtube")).toEqual(["x", "youtube"]);
    });

    it("returns empty for blank input", () => {
        expect(parseLaunchShowcasePlatformList("  ,  ")).toEqual([]);
    });
});

describe("launchShowcasePublicDisplayPolicy", () => {
    const tierASettings: LaunchShowcasePublicDisplaySettings = {
        chartEligiblePlatforms: ["x", "youtube"],
        redactPlatformCaptionOnPublicChart: true,
        redactPlatformPreviewImageOnPublicChart: true,
        productEmbedPlatforms: ["instagram", "facebook", "threads"],
        redactProductCaptionWhenEmbed: true,
    };

    beforeEach(() => {
        setPublicDisplay(tierASettings);
    });

    it("resolveOnChartForPlatform follows chart eligibility", () => {
        expect(isPlatformChartEligible("x")).toBe(true);
        expect(isPlatformChartEligible("instagram")).toBe(false);
        expect(resolveOnChartForPlatform("youtube")).toBe(true);
        expect(resolveOnChartForPlatform("tiktok")).toBe(false);
    });

    it("publicProductPostDisplayMode uses embed allowlist", () => {
        expect(publicProductPostDisplayMode("instagram")).toBe("embed");
        expect(publicProductPostDisplayMode("x")).toBe("apiFallback");
    });

    it("shouldRedactProductCaptionForPublicDisplay when embed + flag enabled", () => {
        expect(shouldRedactProductCaptionForPublicDisplay("instagram")).toBe(true);
        expect(shouldRedactProductCaptionForPublicDisplay("x")).toBe(false);

        setPublicDisplay({ ...tierASettings, redactProductCaptionWhenEmbed: false });
        expect(shouldRedactProductCaptionForPublicDisplay("instagram")).toBe(false);
    });

    it("toLaunchShowcasePublicChartPostDto redacts caption and preview by default", () => {
        const dto = toLaunchShowcasePublicChartPostDto(basePost());
        expect(dto.caption).toBeNull();
        expect(dto.previewImageUrl).toBeNull();
        expect(dto.title).toBe("Launch");
        expect(dto.postUrl).toBe("https://www.instagram.com/p/abc/");
    });

    it("toLaunchShowcasePublicChartPostDto preserves fields when redaction disabled", () => {
        setPublicDisplay({
            ...tierASettings,
            redactPlatformCaptionOnPublicChart: false,
            redactPlatformPreviewImageOnPublicChart: false,
        });
        const dto = toLaunchShowcasePublicChartPostDto(basePost());
        expect(dto.caption).toBe("API caption");
        expect(dto.previewImageUrl).toBe("https://cdn.example.test/launch-showcase/org-1/post-1/preview.webp");
    });
});