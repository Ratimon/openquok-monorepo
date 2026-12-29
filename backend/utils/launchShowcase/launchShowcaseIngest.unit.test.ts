import { parseSocialPostUrl } from "./launchShowcaseIngest";

describe("parseSocialPostUrl", () => {
    it("parses X status URLs", () => {
        expect(parseSocialPostUrl("https://x.com/user/status/1234567890")).toEqual({
            platform: "x",
            externalId: "1234567890",
        });
        expect(parseSocialPostUrl("https://twitter.com/user/status/99")).toEqual({
            platform: "x",
            externalId: "99",
        });
    });

    it("parses YouTube watch and short URLs", () => {
        expect(parseSocialPostUrl("https://www.youtube.com/watch?v=abc123_-")).toEqual({
            platform: "youtube",
            externalId: "abc123_-",
        });
        expect(parseSocialPostUrl("https://youtu.be/shortid")).toEqual({
            platform: "youtube",
            externalId: "shortid",
        });
    });

    it("parses Facebook Page post URLs and rejects stories", () => {
        expect(parseSocialPostUrl("https://www.facebook.com/555/posts/777")).toEqual({
            platform: "facebook",
            externalId: "555_777",
        });
        const pfbidUrl =
            "https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&id=61591368794883";
        expect(parseSocialPostUrl(pfbidUrl)).toEqual({
            platform: "facebook",
            externalId: pfbidUrl,
            graphLookupUrl: pfbidUrl,
        });
        expect(parseSocialPostUrl("https://www.facebook.com/stories/123")).toBeNull();
    });

    it("parses Instagram and Threads URLs and rejects stories", () => {
        expect(parseSocialPostUrl("https://www.instagram.com/p/AbCdEf/")).toEqual({
            platform: "instagram",
            externalId: "AbCdEf",
            graphLookupUrl: "https://www.instagram.com/p/AbCdEf/",
        });
        expect(parseSocialPostUrl("https://www.instagram.com/stories/user/123")).toBeNull();
        expect(parseSocialPostUrl("https://www.threads.net/@user/post/987")).toEqual({
            platform: "threads",
            externalId: "987",
        });
    });

    it("parses TikTok video URLs", () => {
        expect(parseSocialPostUrl("https://www.tiktok.com/@creator/video/7123456789")).toEqual({
            platform: "tiktok",
            externalId: "7123456789",
        });
    });

    it("returns null for unsupported hosts", () => {
        expect(parseSocialPostUrl("https://example.com/post/1")).toBeNull();
    });
});