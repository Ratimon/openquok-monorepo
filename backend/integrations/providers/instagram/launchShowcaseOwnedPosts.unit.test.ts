import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";

import { fetchInstagramOwnedPostById } from "./launchShowcaseOwnedPosts.js";

jest.mock("./instagramInsightsAnalytics.js", () => ({
    fetchInstagramMediaInsights: jest.fn(async () => []),
}));

describe("instagram launchShowcaseOwnedPosts", () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
        global.fetch = jest.fn() as typeof fetch;
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("maps previewSourceUrl from Graph media fields on fetchInstagramOwnedPostById", async () => {
        jest.mocked(global.fetch).mockResolvedValue({
            ok: true,
            json: async () => ({
                id: "17841400009999999",
                caption: "Launch day",
                media_type: "IMAGE",
                media_product_type: "FEED",
                timestamp: "2026-06-01T12:00:00+0000",
                permalink: "https://www.instagram.com/p/ABC123/",
                like_count: 12,
                comments_count: 3,
                owner: { id: "ig-user-1" },
                media_url: "https://cdn.instagram.com/photo.jpg",
                thumbnail_url: "https://cdn.instagram.com/thumb.jpg",
            }),
        } as unknown as Response);

        const owned = await fetchInstagramOwnedPostById({
            accessToken: "token",
            igUserId: "ig-user-1",
            mediaId: "17841400009999999",
            providerIdentifier: "instagram-business",
        });

        expect(owned).not.toBeNull();
        expect(owned?.previewSourceUrl).toBe("https://cdn.instagram.com/photo.jpg");
        expect(owned?.mediaKind).toBe("image");
        expect(owned?.externalId).toBe("17841400009999999");
    });

    it("uses thumbnail_url for VIDEO rows from Graph", async () => {
        jest.mocked(global.fetch).mockResolvedValue({
            ok: true,
            json: async () => ({
                id: "17841400008888888",
                caption: "Reel",
                media_type: "VIDEO",
                media_product_type: "REELS",
                timestamp: "2026-06-02T12:00:00+0000",
                permalink: "https://www.instagram.com/reel/XYZ/",
                owner: { id: "ig-user-1" },
                media_url: "https://cdn.instagram.com/video.mp4",
                thumbnail_url: "https://cdn.instagram.com/reel-thumb.jpg",
            }),
        } as unknown as Response);

        const owned = await fetchInstagramOwnedPostById({
            accessToken: "token",
            igUserId: "ig-user-1",
            mediaId: "17841400008888888",
            providerIdentifier: "instagram-standalone",
        });

        expect(owned?.previewSourceUrl).toBe("https://cdn.instagram.com/reel-thumb.jpg");
        expect(owned?.mediaKind).toBe("video");
    });

    it("resolves shortcode mediaId via owned media feed without calling Graph with shortcode", async () => {
        const graphLookup = "https://www.instagram.com/p/SHORTCODE/";
        jest.mocked(global.fetch).mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes("/?id=")) {
                return {
                    ok: false,
                    json: async () => ({ error: { message: "lookup failed" } }),
                } as unknown as Response;
            }
            if (url.includes("/media?")) {
                return {
                    ok: true,
                    json: async () => ({
                        data: [
                            {
                                id: "17841400007777777",
                                caption: "From feed",
                                media_type: "IMAGE",
                                media_product_type: "FEED",
                                timestamp: "2026-06-03T12:00:00+0000",
                                permalink: graphLookup,
                                media_url: "https://cdn.instagram.com/from-feed.jpg",
                            },
                        ],
                    }),
                } as unknown as Response;
            }
            throw new Error(`unexpected fetch: ${url}`);
        });

        const owned = await fetchInstagramOwnedPostById({
            accessToken: "token",
            igUserId: "ig-user-1",
            mediaId: "SHORTCODE",
            providerIdentifier: "instagram-business",
            permalinkUrl: graphLookup,
        });

        expect(owned?.externalId).toBe("17841400007777777");
        expect(owned?.previewSourceUrl).toBe("https://cdn.instagram.com/from-feed.jpg");
        const urls = jest.mocked(global.fetch).mock.calls.map((c) => String(c[0]));
        expect(urls.some((u) => u.includes("/SHORTCODE?"))).toBe(false);
    });
});