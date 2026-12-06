import { UploadFactory } from "../../connections/upload/upload.factory";
import { storageR2Repository } from "../../repositories/index";
import {
    objectKeyFromPublicMediaUrl,
    publicUrlForObjectKey,
} from "../../repositories/MediaRepository";
import { fetchWithTimeout } from "../../utils/http/fetchWithTimeout";
import { withOperationTimeout } from "../../utils/withOperationTimeout";

const X_MEDIA_ERROR_PREFIX = "Failed to download media for X";
const STORAGE_DOWNLOAD_TIMEOUT_MS = 60_000;
const MEDIA_HTTP_FETCH_TIMEOUT_MS = 60_000;

function assertPublishableMediaPath(trimmed: string): void {
    if (/^blob:/i.test(trimmed) || /^data:/i.test(trimmed)) {
        throw new Error(
            `${X_MEDIA_ERROR_PREFIX} (cover or media is still a browser-only URL; save or schedule again so it uploads to workspace storage)`
        );
    }
}

async function downloadObjectKey(key: string): Promise<Buffer | null> {
    const normalized = key.replace(/^\/+/, "").trim();
    if (!normalized) return null;
    try {
        const upload = UploadFactory.createStorage(storageR2Repository);
        const { buffer } = await withOperationTimeout(
            upload.downloadObject(normalized),
            STORAGE_DOWNLOAD_TIMEOUT_MS,
            "Storage media download"
        );
        return buffer;
    } catch (error) {
        if (error instanceof Error && /timed out/i.test(error.message)) {
            throw error;
        }
        return null;
    }
}

async function fetchHttpUrl(url: string): Promise<{ buffer: Buffer } | { status: number } | null> {
    try {
        const res = await fetchWithTimeout(url, { timeoutMs: MEDIA_HTTP_FETCH_TIMEOUT_MS });
        if (!res.ok) {
            return { status: res.status };
        }
        return { buffer: Buffer.from(await res.arrayBuffer()) };
    } catch (error) {
        if (error instanceof Error && /timed out/i.test(error.message)) {
            throw error;
        }
        return null;
    }
}

/**
 * Loads workspace media for server-side publish (X upload, etc.).
 * Prefers storage API / local disk ({@link UploadFactory.createStorage}) over public HTTP
 * so dev and prod work when CDN/public URLs 404 but the object exists in R2 or on disk.
 */
export async function loadWorkspaceMediaBuffer(pathOrUrl: string): Promise<Buffer> {
    const trimmed = pathOrUrl.trim();
    if (!trimmed) {
        throw new Error("Media path is empty");
    }
    assertPublishableMediaPath(trimmed);

    if (/^https?:\/\//i.test(trimmed)) {
        const hostedKey = objectKeyFromPublicMediaUrl(trimmed);
        if (hostedKey) {
            const fromStorage = await downloadObjectKey(hostedKey);
            if (fromStorage) return fromStorage;
        }

        const fetched = await fetchHttpUrl(trimmed);
        if (fetched && "buffer" in fetched) return fetched.buffer;
        if (fetched && "status" in fetched) {
            throw new Error(`${X_MEDIA_ERROR_PREFIX} (HTTP ${fetched.status})`);
        }
        throw new Error(`${X_MEDIA_ERROR_PREFIX} (HTTP fetch failed)`);
    }

    const fromStorage = await downloadObjectKey(trimmed);
    if (fromStorage) return fromStorage;

    const publicUrl = publicUrlForObjectKey(trimmed);
    if (publicUrl) {
        const fetched = await fetchHttpUrl(publicUrl);
        if (fetched && "buffer" in fetched) return fetched.buffer;
        if (fetched && "status" in fetched) {
            throw new Error(`${X_MEDIA_ERROR_PREFIX} (HTTP ${fetched.status})`);
        }
    }

    throw new Error(`${X_MEDIA_ERROR_PREFIX} (could not load from storage or public URL)`);
}