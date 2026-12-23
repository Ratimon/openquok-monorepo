/** Public profile URL for a connected channel — links only, no API media. */
export function buildPublicIntegrationProfileUrl(
    providerIdentifier: string,
    profile: string | null,
    internalId: string
): string | null {
    const id = providerIdentifier.trim().toLowerCase();
    const rawProfile = (profile ?? "").trim();
    const handle = rawProfile.replace(/^@/, "");
    const internal = internalId.trim();

    if (rawProfile && /^https?:\/\//i.test(rawProfile)) {
        return rawProfile;
    }

    switch (id) {
        case "x":
        case "twitter":
            return handle ? `https://x.com/${encodeURIComponent(handle)}` : null;
        case "youtube":
            if (handle) {
                return `https://www.youtube.com/@${encodeURIComponent(handle.replace(/^@/, ""))}`;
            }
            return internal ? `https://www.youtube.com/channel/${encodeURIComponent(internal)}` : null;
        case "facebook":
            if (internal) return `https://www.facebook.com/${encodeURIComponent(internal)}`;
            return handle ? `https://www.facebook.com/${encodeURIComponent(handle)}` : null;
        case "instagram":
        case "instagram-business":
        case "instagram-standalone":
            return handle ? `https://www.instagram.com/${encodeURIComponent(handle)}/` : null;
        case "threads":
            return handle ? `https://www.threads.net/@${encodeURIComponent(handle)}` : null;
        case "tiktok":
            return handle ? `https://www.tiktok.com/@${encodeURIComponent(handle)}` : null;
        case "bluesky":
            return handle.includes(".")
                ? `https://bsky.app/profile/${encodeURIComponent(handle)}`
                : null;
        default:
            return null;
    }
}