import { tiktokPreviewSourceUrlFromCover } from "./tiktokPreviewSourceUrl";

describe("tiktokPreviewSourceUrlFromCover", () => {
    it("returns trimmed cover URL", () => {
        expect(
            tiktokPreviewSourceUrlFromCover(
                "  https://p16-sign.tiktokcdn.com/cover.jpeg  "
            )
        ).toBe("https://p16-sign.tiktokcdn.com/cover.jpeg");
    });

    it("returns null for missing or blank cover", () => {
        expect(tiktokPreviewSourceUrlFromCover(undefined)).toBeNull();
        expect(tiktokPreviewSourceUrlFromCover(null)).toBeNull();
        expect(tiktokPreviewSourceUrlFromCover("")).toBeNull();
        expect(tiktokPreviewSourceUrlFromCover("   ")).toBeNull();
    });
});