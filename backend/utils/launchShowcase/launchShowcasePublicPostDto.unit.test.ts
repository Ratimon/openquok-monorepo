import {
    toLaunchShowcaseChartPostDto,
    toLaunchShowcasePublicProductPostDto,
    previewImageUrlForShowcasePost,
    publicShowcasePostPreviewImageUrl,
    resolveOwnedPostPreviewImageFields,
} from "./launchShowcasePublicPostDto";
import type { LaunchShowcasePostRow } from "../../data/types/launchShowcaseTypes";

jest.mock("../../repositories/MediaRepository", () => ({
    publicUrlForObjectKey: jest.fn((key: string) => `https://cdn.example.test/${key}`),
}));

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
        caption: "Hello",
        post_url: "https://www.instagram.com/p/abc/",
        published_at: "2026-01-01T00:00:00.000Z",
        preview_storage_key: null,
        ...overrides,
    };
}

describe("launchShowcasePublicPostDto", () => {
    it("returns null preview URL when storage key is missing", () => {
        expect(previewImageUrlForShowcasePost(basePost())).toBeNull();
    });

    it("maps chart post DTO with resolved preview URL", () => {
        const dto = toLaunchShowcaseChartPostDto(
            basePost({
                preview_storage_key: "launch-showcase/org-1/post-1/preview.webp",
            })
        );
        expect(dto.previewImageUrl).toBe(
            "https://cdn.example.test/launch-showcase/org-1/post-1/preview.webp"
        );
        expect(dto.postUrl).toBe("https://www.instagram.com/p/abc/");
        expect(dto.mediaKind).toBe("image");
    });

    it("maps public product post preview to same-origin API URL", () => {
        const post = basePost({
            id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
            preview_storage_key: "launch-showcase/org-1/post-1/preview.webp",
        });
        expect(publicShowcasePostPreviewImageUrl(post)).toBe(
            "/api/v1/launch-showcase/posts/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee/preview-image"
        );
        const dto = toLaunchShowcasePublicProductPostDto(post);
        expect(dto.previewImageUrl).toBe(publicShowcasePostPreviewImageUrl(post));
    });

    it("resolveOwnedPostPreviewImageFields prefers persisted R2 URL over ephemeral CDN", () => {
        expect(
            resolveOwnedPostPreviewImageFields({
                existingShowcasePost: {
                    preview_storage_key: "launch-showcase/org-1/post-1/preview.webp",
                },
                owned: {
                    mediaKind: "image",
                    previewSourceUrl: "https://scontent.cdninstagram.com/ephemeral.jpg",
                },
            })
        ).toEqual({
            previewImageUrl: "https://cdn.example.test/launch-showcase/org-1/post-1/preview.webp",
            previewImageSourceUrl: null,
        });
    });

    it("resolveOwnedPostPreviewImageFields exposes ephemeral CDN for image/video when R2 is missing", () => {
        expect(
            resolveOwnedPostPreviewImageFields({
                existingShowcasePost: null,
                owned: {
                    mediaKind: "video",
                    previewSourceUrl: "  https://scontent.cdninstagram.com/reel.jpg ",
                },
            })
        ).toEqual({
            previewImageUrl: null,
            previewImageSourceUrl: "https://scontent.cdninstagram.com/reel.jpg",
        });
    });

    it("resolveOwnedPostPreviewImageFields omits ephemeral CDN for text posts", () => {
        expect(
            resolveOwnedPostPreviewImageFields({
                existingShowcasePost: null,
                owned: { mediaKind: "text", previewSourceUrl: "https://scontent.cdninstagram.com/x.jpg" },
            })
        ).toEqual({
            previewImageUrl: null,
            previewImageSourceUrl: null,
        });
    });
});