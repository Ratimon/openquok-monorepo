import type {
    LaunchShowcaseMediaKind,
    LaunchShowcasePlatform,
    LaunchShowcasePostRow,
    ShowcaseOwnedPost,
} from "../../data/types/launchShowcaseTypes";
import { publicUrlForObjectKey } from "../../repositories/MediaRepository";

export type LaunchShowcasePublicPostPreviewFields = {
    previewImageUrl: string | null;
};

export type LaunchShowcaseChartPostDto = LaunchShowcasePublicPostPreviewFields & {
    platform: LaunchShowcasePlatform;
    title: string | null;
    caption: string | null;
    postUrl: string;
    mediaKind: LaunchShowcaseMediaKind;
};

export type LaunchShowcasePublicProductPostDto = LaunchShowcaseChartPostDto & {
    id: string;
};

export function previewImageUrlForShowcasePost(
    post: Pick<LaunchShowcasePostRow, "preview_storage_key">
): string | null {
    const key = post.preview_storage_key?.trim();
    if (!key) return null;
    return publicUrlForObjectKey(key);
}

const PUBLIC_SHOWCASE_POST_PREVIEW_API_PREFIX = "/api/v1/launch-showcase/posts";

/** Same-origin preview URL served from object storage (reliable when public CDN base is misconfigured). */
export function publicShowcasePostPreviewImageUrl(
    post: Pick<LaunchShowcasePostRow, "id" | "preview_storage_key">
): string | null {
    const key = post.preview_storage_key?.trim();
    if (!key) return null;
    return `${PUBLIC_SHOWCASE_POST_PREVIEW_API_PREFIX}/${encodeURIComponent(post.id)}/preview-image`;
}

/** Owner submit-wizard preview: prefer persisted R2 thumb; else ephemeral CDN for proxied session preview. */
export function resolveOwnedPostPreviewImageFields(params: {
    existingShowcasePost: Pick<LaunchShowcasePostRow, "preview_storage_key"> | null;
    owned: Pick<ShowcaseOwnedPost, "previewSourceUrl" | "mediaKind">;
}): { previewImageUrl: string | null; previewImageSourceUrl: string | null } {
    const previewImageUrl = params.existingShowcasePost
        ? previewImageUrlForShowcasePost(params.existingShowcasePost)
        : null;
    if (previewImageUrl) {
        return { previewImageUrl, previewImageSourceUrl: null };
    }

    const mediaKind = params.owned.mediaKind;
    if (mediaKind !== "image" && mediaKind !== "video") {
        return { previewImageUrl: null, previewImageSourceUrl: null };
    }

    const source = params.owned.previewSourceUrl?.trim() ?? "";
    return {
        previewImageUrl: null,
        previewImageSourceUrl: source || null,
    };
}

export function toLaunchShowcaseChartPostDto(post: LaunchShowcasePostRow): LaunchShowcaseChartPostDto {
    return {
        platform: post.platform,
        title: post.title,
        caption: post.caption,
        postUrl: post.post_url,
        mediaKind: post.media_kind,
        previewImageUrl: previewImageUrlForShowcasePost(post),
    };
}

export function toLaunchShowcasePublicProductPostDto(
    post: LaunchShowcasePostRow
): LaunchShowcasePublicProductPostDto {
    return {
        id: post.id,
        ...toLaunchShowcaseChartPostDto(post),
        previewImageUrl: publicShowcasePostPreviewImageUrl(post),
    };
}