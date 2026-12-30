export type YoutubeThumbnailSet = {
    maxres?: { url?: string | null };
    standard?: { url?: string | null };
    high?: { url?: string | null };
    medium?: { url?: string | null };
    default?: { url?: string | null };
};

/** Best available YouTube video thumbnail URL for showcase preview ingest. */
export function youtubePreviewSourceUrlFromThumbnails(
    thumbnails: YoutubeThumbnailSet | null | undefined
): string | null {
    if (!thumbnails) return null;
    const ordered = [
        thumbnails.maxres?.url,
        thumbnails.standard?.url,
        thumbnails.high?.url,
        thumbnails.medium?.url,
        thumbnails.default?.url,
    ];
    for (const url of ordered) {
        const trimmed = url?.trim();
        if (trimmed) return trimmed;
    }
    return null;
}