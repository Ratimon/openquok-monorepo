import { instagramPreviewSourceUrlFromMediaRow } from "./instagramPreviewSourceUrl";

describe("instagramPreviewSourceUrlFromMediaRow", () => {
    it("uses thumbnail_url for VIDEO", () => {
        expect(
            instagramPreviewSourceUrlFromMediaRow({
                media_type: "VIDEO",
                thumbnail_url: "https://cdn.example/thumb.jpg",
                media_url: "https://cdn.example/video.mp4",
            })
        ).toBe("https://cdn.example/thumb.jpg");
    });

    it("uses media_url for IMAGE", () => {
        expect(
            instagramPreviewSourceUrlFromMediaRow({
                media_type: "IMAGE",
                media_url: "https://cdn.example/photo.jpg",
                thumbnail_url: "https://cdn.example/thumb.jpg",
            })
        ).toBe("https://cdn.example/photo.jpg");
    });

    it("uses media_url for CAROUSEL_ALBUM", () => {
        expect(
            instagramPreviewSourceUrlFromMediaRow({
                media_type: "CAROUSEL_ALBUM",
                media_url: "https://cdn.example/carousel.jpg",
            })
        ).toBe("https://cdn.example/carousel.jpg");
    });

    it("falls back when primary field is missing", () => {
        expect(
            instagramPreviewSourceUrlFromMediaRow({
                media_type: "VIDEO",
                media_url: "https://cdn.example/frame.jpg",
            })
        ).toBe("https://cdn.example/frame.jpg");
    });
});