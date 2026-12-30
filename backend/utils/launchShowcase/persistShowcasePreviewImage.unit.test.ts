import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";

import type { StorageR2Repository } from "../../repositories/StorageR2Repository";

jest.mock("../images/externalImageFetch", () => ({
    ExternalImageFetchError: class ExternalImageFetchError extends Error {
        constructor(
            message: string,
            readonly statusCode: number
        ) {
            super(message);
            this.name = "ExternalImageFetchError";
        }
    },
    fetchAllowlistedExternalImage: jest.fn(),
}));

import { ExternalImageFetchError, fetchAllowlistedExternalImage } from "../images/externalImageFetch";
import {
    launchShowcasePreviewStorageKey,
    persistShowcasePreviewImage,
} from "./persistShowcasePreviewImage";

/** 1×1 PNG — enough for sharp to compress in unit tests. */
const TINY_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
);

function mockStorage(configured = true): StorageR2Repository {
    return {
        isConfigured: () => configured,
        putObject: jest.fn(async () => undefined),
    } as unknown as StorageR2Repository;
}

describe("launchShowcasePreviewStorageKey", () => {
    it("uses a stable launch-showcase path per org and showcase post", () => {
        expect(launchShowcasePreviewStorageKey("org-1", "post-9")).toBe(
            "launch-showcase/org-1/post-9/preview.webp"
        );
    });
});

describe("persistShowcasePreviewImage", () => {
    beforeEach(() => {
        jest.mocked(fetchAllowlistedExternalImage).mockReset();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it("returns null when R2 is not configured", async () => {
        const storage = mockStorage(false);
        const key = await persistShowcasePreviewImage({
            organizationId: "org-1",
            showcasePostId: "post-1",
            previewSourceUrl: "https://scontent.cdninstagram.com/photo.jpg",
            storageR2Repository: storage,
        });
        expect(key).toBeNull();
        expect(fetchAllowlistedExternalImage).not.toHaveBeenCalled();
    });

    it("returns null when preview source URL is blank", async () => {
        const storage = mockStorage(true);
        const key = await persistShowcasePreviewImage({
            organizationId: "org-1",
            showcasePostId: "post-1",
            previewSourceUrl: "   ",
            storageR2Repository: storage,
        });
        expect(key).toBeNull();
        expect(fetchAllowlistedExternalImage).not.toHaveBeenCalled();
    });

    it("downloads via allowlisted fetch with CDN referer headers, compresses to webp, uploads, and returns the storage key", async () => {
        jest.mocked(fetchAllowlistedExternalImage).mockResolvedValue({
            buffer: TINY_PNG,
            contentType: "image/jpeg",
        });

        const storage = mockStorage(true);
        const sourceUrl = "https://scontent.cdninstagram.com/ephemeral.jpg";
        const expectedKey = launchShowcasePreviewStorageKey("org-42", "showcase-7");

        const key = await persistShowcasePreviewImage({
            organizationId: "org-42",
            showcasePostId: "showcase-7",
            previewSourceUrl: sourceUrl,
            storageR2Repository: storage,
        });

        expect(key).toBe(expectedKey);
        expect(fetchAllowlistedExternalImage).toHaveBeenCalledWith(sourceUrl);
        expect(storage.putObject).toHaveBeenCalledWith(
            expectedKey,
            expect.any(Buffer),
            "image/webp"
        );
        const uploaded = jest.mocked(storage.putObject).mock.calls[0]?.[1] as Buffer;
        expect(uploaded.length).toBeGreaterThan(0);
        expect(uploaded.subarray(0, 4).toString("ascii")).toBe("RIFF");
    });

    it("throws when the preview download returns a non-OK status", async () => {
        jest.mocked(fetchAllowlistedExternalImage).mockRejectedValue(
            new ExternalImageFetchError("Failed to fetch image: 403 Forbidden", 403)
        );

        await expect(
            persistShowcasePreviewImage({
                organizationId: "org-1",
                showcasePostId: "post-1",
                previewSourceUrl: "https://scontent.cdninstagram.com/forbidden.jpg",
                storageR2Repository: mockStorage(true),
            })
        ).rejects.toThrow("Preview download failed (HTTP 403)");
    });
});