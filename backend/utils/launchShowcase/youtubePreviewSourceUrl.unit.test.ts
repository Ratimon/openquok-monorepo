import { youtubePreviewSourceUrlFromThumbnails } from "./youtubePreviewSourceUrl";

describe("youtubePreviewSourceUrlFromThumbnails", () => {
    it("prefers higher-resolution thumbnails", () => {
        expect(
            youtubePreviewSourceUrlFromThumbnails({
                default: { url: "https://i.ytimg.com/default.jpg" },
                medium: { url: "https://i.ytimg.com/mqdefault.jpg" },
                high: { url: "https://i.ytimg.com/hqdefault.jpg" },
            })
        ).toBe("https://i.ytimg.com/hqdefault.jpg");
    });

    it("returns null when no usable url", () => {
        expect(youtubePreviewSourceUrlFromThumbnails({})).toBeNull();
        expect(youtubePreviewSourceUrlFromThumbnails(null)).toBeNull();
    });
});