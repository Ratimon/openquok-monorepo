export type InstagramPreviewMediaFields = {
    media_type?: string;
    media_url?: string;
    thumbnail_url?: string;
};

/** Picks an ingest-time preview URL from Graph media fields (expires; copy to storage at ingest). */
export function instagramPreviewSourceUrlFromMediaRow(
    row: InstagramPreviewMediaFields
): string | null {
    const type = (row.media_type ?? "").toUpperCase();
    const thumbnail = row.thumbnail_url?.trim();
    const media = row.media_url?.trim();
    if (type === "VIDEO" || type === "REELS") return thumbnail || media || null;
    if (type === "IMAGE" || type === "CAROUSEL_ALBUM") return media || thumbnail || null;
    return media || thumbnail || null;
}