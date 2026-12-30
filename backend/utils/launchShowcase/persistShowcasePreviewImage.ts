import type { StorageR2Repository } from "../../repositories/StorageR2Repository";
import { ExternalImageFetchError, fetchAllowlistedExternalImage } from "../images/externalImageFetch";

const MAX_RAW_BYTES = 15 * 1024 * 1024;
const MAX_PREVIEW_WIDTH = 1200;
const TARGET_PREVIEW_BYTES = 300 * 1024;

export function launchShowcasePreviewStorageKey(organizationId: string, showcasePostId: string): string {
    const org = organizationId.trim();
    const postId = showcasePostId.trim();
    return `launch-showcase/${org}/${postId}/preview.webp`;
}

async function compressShowcasePreview(raw: Buffer): Promise<Buffer> {
    const sharp = (await import("sharp")).default;
    let quality = 82;
    let last: Buffer | null = null;
    for (let attempt = 0; attempt < 6; attempt += 1) {
        const buf = await sharp(raw)
            .rotate()
            .resize({ width: MAX_PREVIEW_WIDTH, withoutEnlargement: true })
            .webp({ quality })
            .toBuffer();
        last = buf;
        if (buf.length <= TARGET_PREVIEW_BYTES) {
            return buf;
        }
        quality -= 12;
        if (quality < 45) {
            break;
        }
    }
    if (!last) {
        throw new Error("Failed to compress showcase preview image");
    }
    return last;
}

export async function persistShowcasePreviewImage(params: {
    organizationId: string;
    showcasePostId: string;
    previewSourceUrl: string;
    storageR2Repository: StorageR2Repository;
}): Promise<string | null> {
    if (!params.storageR2Repository.isConfigured()) {
        return null;
    }

    const url = params.previewSourceUrl.trim();
    if (!url) {
        return null;
    }

    let raw: Buffer;
    try {
        const fetched = await fetchAllowlistedExternalImage(url);
        if (fetched.buffer.length > MAX_RAW_BYTES) {
            throw new Error(`Preview download exceeds size cap (${fetched.buffer.length} bytes)`);
        }
        raw = fetched.buffer;
    } catch (error) {
        if (error instanceof ExternalImageFetchError) {
            const statusMatch = /Failed to fetch image: (\d+)/.exec(error.message);
            const httpStatus = statusMatch ? Number(statusMatch[1]) : null;
            if (httpStatus !== null && Number.isFinite(httpStatus)) {
                throw new Error(`Preview download failed (HTTP ${httpStatus})`);
            }
            throw new Error(`Preview download failed (${error.message})`);
        }
        throw error;
    }
    const compressed = await compressShowcasePreview(raw);
    const key = launchShowcasePreviewStorageKey(params.organizationId, params.showcasePostId);
    await params.storageR2Repository.putObject(key, compressed, "image/webp");
    return key;
}