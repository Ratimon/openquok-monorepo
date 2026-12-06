import type { TwitterApi } from "twitter-api-v2";

import { loadWorkspaceMediaBuffer } from "../../utils/workspaceMediaBuffer.js";
import { withOperationTimeout } from "../../../utils/withOperationTimeout.js";

const X_MEDIA_UPLOAD_TIMEOUT_MS = 120_000;

type MediaItem = { path: string; bucket?: string };

type SettingsWithMedia = { media?: { items?: MediaItem[] } | MediaItem[] };

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mediaExtFromPath(path: string): string {
    const raw = String(path || "").trim();
    if (!raw) return "";
    try {
        const u = new URL(raw);
        return (u.pathname.split(".").pop() ?? "").toLowerCase();
    } catch {
        return (raw.split("?")[0]?.split("#")[0]?.split(".").pop() ?? "").toLowerCase();
    }
}

function isVideoPath(path: string): boolean {
    const ext = mediaExtFromPath(path);
    return ext === "mp4" || ext === "mov" || ext === "m4v" || path.toLowerCase().includes("video");
}

async function loadMediaBuffer(path: string): Promise<Buffer> {
    return loadWorkspaceMediaBuffer(path);
}

function mimeFromPath(path: string): string {
    const ext = mediaExtFromPath(path);
    if (ext === "gif") return "image/gif";
    if (ext === "png") return "image/png";
    if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
    if (ext === "mp4" || ext === "mov" || ext === "m4v") return "video/mp4";
    return "application/octet-stream";
}

async function prepareImageBuffer(raw: Buffer, path: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const ext = mediaExtFromPath(path);
    if (ext === "gif") {
        return { buffer: raw, mimeType: "image/gif" };
    }

    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(raw, { animated: ext === "gif" }).jpeg().resize({ width: 1000 }).toBuffer();
    return { buffer: jpeg, mimeType: "image/jpeg" };
}

export function extractXMedia(settings: unknown): MediaItem[] {
    if (!isPlainObject(settings)) return [];

    const media = settings.media;
    if (Array.isArray(media)) {
        return media.filter((m): m is MediaItem => !!m && typeof m.path === "string" && m.path.length > 0);
    }

    if (isPlainObject(media) && Array.isArray(media.items)) {
        return media.items.filter(
            (m): m is MediaItem => !!m && typeof m.path === "string" && m.path.length > 0
        );
    }

    return [];
}

export type XUploadedMedia = {
    mediaId: string;
    processing: boolean;
};

const X_UPLOAD_CHUNK_SIZE = 1024 * 1024;

export function isXVideoMediaPath(path: string): boolean {
    return isVideoPath(path);
}

export async function readXMediaProcessingStatus(
    client: TwitterApi,
    mediaId: string
): Promise<
    | { state: string; check_after_secs?: number; error?: { message?: string } }
    | undefined
> {
    const status = await client.v2.get<{
        data: {
            processing_info?: {
                state: string;
                check_after_secs?: number;
                error?: { message?: string };
            };
        };
    }>("media/upload", { command: "STATUS", media_id: mediaId });

    return status.data.processing_info;
}

async function uploadXVideoChunked(client: TwitterApi, path: string): Promise<XUploadedMedia> {
    const raw = await loadMediaBuffer(path);
    const totalBytes = raw.length;
    const mimeType = mimeFromPath(path);

    const init = await client.v2.post<{ data: { id: string } }>("media/upload/initialize", {
        media_type: mimeType,
        total_bytes: totalBytes,
        media_category: "tweet_video",
    });
    const mediaId = init.data.id;

    const chunkSize = X_UPLOAD_CHUNK_SIZE;
    const totalChunkCount = Math.ceil(totalBytes / chunkSize);
    for (let index = 0; index < totalChunkCount; index++) {
        const start = index * chunkSize;
        const end = Math.min(start + chunkSize, totalBytes);
        await client.v2.post(
            `media/upload/${mediaId}/append`,
            {
                segment_index: index,
                media: raw.subarray(start, end),
            },
            { forceBodyMode: "form-data" }
        );
    }

    const finalize = await client.v2.post<{
        data: {
            id: string;
            processing_info?: { state: string; check_after_secs?: number; error?: { message?: string } };
        };
    }>(`media/upload/${mediaId}/finalize`);

    const processing = finalize.data.processing_info;
    if (processing?.state === "failed") {
        const detail = processing.error?.message ? `: ${processing.error.message}` : "";
        throw new Error(`X failed to process the uploaded video${detail}`);
    }

    return {
        mediaId,
        processing: Boolean(processing && processing.state !== "succeeded"),
    };
}

export async function uploadSingleXMediaPath(
    client: TwitterApi,
    path: string,
    asArticleImage: boolean
): Promise<XUploadedMedia> {
    if (isVideoPath(path)) {
        if (asArticleImage) {
            throw new Error("X articles only support images.");
        }
        return uploadXVideoChunked(client, path);
    }

    const ext = mediaExtFromPath(path);
    if (asArticleImage && ext === "gif") {
        throw new Error("X articles do not support GIF images.");
    }

    const raw = await loadMediaBuffer(path);
    const sharp = (await import("sharp")).default;

    if (asArticleImage) {
        const jpeg = await sharp(raw).resize({ width: 1000 }).jpeg().toBuffer();
        const mediaId = await withOperationTimeout(
            client.v2.uploadMedia(jpeg, {
                media_type: "image/jpeg",
                media_category: "tweet_image",
            }),
            X_MEDIA_UPLOAD_TIMEOUT_MS,
            "X media upload"
        );
        return { mediaId, processing: false };
    }

    const { buffer, mimeType } = await prepareImageBuffer(raw, path);
    const mediaId = await withOperationTimeout(
        client.v1.uploadMedia(buffer, { mimeType, target: "tweet" }),
        X_MEDIA_UPLOAD_TIMEOUT_MS,
        "X media upload"
    );
    return { mediaId, processing: false };
}

export async function uploadXMediaPaths(
    client: TwitterApi,
    paths: string[],
    asArticleImage: boolean
): Promise<{ mediaIds: string[]; processingIds: string[] }> {
    const mediaIds: string[] = [];
    const processingIds: string[] = [];

    for (const path of paths) {
        const uploaded = await uploadSingleXMediaPath(client, path, asArticleImage);
        mediaIds.push(uploaded.mediaId);
        if (uploaded.processing) processingIds.push(uploaded.mediaId);
    }

    return { mediaIds, processingIds };
}

export async function waitForXMediaProcessing(client: TwitterApi, mediaId: string): Promise<void> {
    let waitedMs = 0;
    const maxWaitMs = 7 * 60 * 1000;
    let processing = await readXMediaProcessingStatus(client, mediaId);

    while (processing && processing.state !== "succeeded") {
        if (processing.state === "failed" || waitedMs >= maxWaitMs) {
            const detail = processing.error?.message ? `: ${processing.error.message}` : "";
            throw new Error(`X failed to process the uploaded video${detail}`);
        }
        const waitMs = (processing.check_after_secs || 1) * 1000;
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        waitedMs += waitMs;
        processing = await readXMediaProcessingStatus(client, mediaId);
    }
}

function assertXMediaConstraints(paths: string[]): void {
    if (paths.length === 0) return;
    const hasVideo = paths.some((path) => isVideoPath(path));
    if (hasVideo && paths.length > 1) {
        throw new Error("X allows one video or up to four images per post, not both.");
    }
    if (paths.length > 4) {
        throw new Error("X allows up to four images per post.");
    }
}

export async function uploadXMediaForSettings(client: TwitterApi, settings: unknown): Promise<string[]> {
    const media = extractXMedia(settings);
    assertXMediaConstraints(media.map((item) => item.path));
    if (media.length === 0) return [];

    const { mediaIds, processingIds } = await uploadXMediaPaths(
        client,
        media.map((item) => item.path),
        false
    );
    for (const mediaId of processingIds) {
        await waitForXMediaProcessing(client, mediaId);
    }
    return mediaIds;
}
