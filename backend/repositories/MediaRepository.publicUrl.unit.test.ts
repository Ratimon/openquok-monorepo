import { objectKeyFromPublicMediaUrl } from "./MediaRepository";

describe("objectKeyFromPublicMediaUrl", () => {
    it("returns key when URL is under the configured base", () => {
        const base = "https://cdn.example.com";
        expect(
            objectKeyFromPublicMediaUrl(`${base}/org-1/upload/photo.jpg`, base)
        ).toBe("org-1/upload/photo.jpg");
    });

    it("strips query and hash", () => {
        const base = "https://cdn.example.com";
        expect(
            objectKeyFromPublicMediaUrl(`${base}/a/b.png?v=1#x`, base)
        ).toBe("a/b.png");
    });

    it("returns null for foreign hosts", () => {
        expect(
            objectKeyFromPublicMediaUrl("https://other.example/img.jpg", "https://cdn.example.com")
        ).toBeNull();
    });
});