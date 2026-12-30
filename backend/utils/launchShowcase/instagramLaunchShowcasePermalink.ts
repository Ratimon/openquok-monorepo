/** Instagram Graph media ids are numeric; permalink shortcodes are not. */
export function isInstagramGraphMediaId(id: string): boolean {
    return /^\d+$/.test(id.trim());
}

/** Extracts `/p|reel|tv/{code}` shortcode from a public Instagram URL. */
export function instagramShortcodeFromPostUrl(url: string): string | null {
    try {
        const parsed = new URL(url.includes("://") ? url : `https://${url}`);
        const m = parsed.pathname.match(/\/(p|reel|tv)\/([^/?#]+)/i);
        return m?.[2]?.trim() || null;
    } catch {
        return null;
    }
}

function normalizedInstagramPermalinkKey(url: string): string | null {
    const shortcode = instagramShortcodeFromPostUrl(url);
    if (!shortcode) return null;
    try {
        const parsed = new URL(url.includes("://") ? url : `https://${url}`);
        const kindMatch = parsed.pathname.match(/\/(p|reel|tv)\//i);
        const kind = (kindMatch?.[1] ?? "p").toLowerCase();
        return `${kind}:${shortcode.toLowerCase()}`;
    } catch {
        return `p:${shortcode.toLowerCase()}`;
    }
}

export function instagramPermalinksReferToSamePost(a: string, b: string): boolean {
    const keyA = normalizedInstagramPermalinkKey(a);
    const keyB = normalizedInstagramPermalinkKey(b);
    if (!keyA || !keyB) return false;
    return keyA === keyB;
}