/** TikTok `cover_image_url` for showcase preview ingest (short TTL; copy to storage at ingest). */
export function tiktokPreviewSourceUrlFromCover(
    cover_image_url?: string | null
): string | null {
    const trimmed = cover_image_url?.trim();
    return trimmed || null;
}