import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";

type GraphIdLookupJson = {
    id?: string;
    error?: { message?: string; code?: number };
};

/** Canonical + minimal Facebook permalink shapes for Graph `/?id=` lookup. */
export function metaGraphPublicUrlLookupCandidates(publicUrl: string): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    const add = (value: string) => {
        const trimmed = value.trim();
        if (!trimmed || seen.has(trimmed)) return;
        seen.add(trimmed);
        out.push(trimmed);
    };

    add(publicUrl);
    try {
        const parsed = new URL(publicUrl.includes("://") ? publicUrl : `https://${publicUrl}`);
        const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
        if (host === "instagram.com") {
            const m = parsed.pathname.match(/\/(p|reel|tv)\/([^/?#]+)/i);
            if (m?.[1] && m?.[2]) {
                const kind = m[1].toLowerCase();
                const code = m[2];
                add(`https://www.instagram.com/${kind}/${code}/`);
                add(`https://www.instagram.com/${kind}/${code}`);
                add(`https://instagram.com/${kind}/${code}/`);
            }
        }
        const storyFbid = parsed.searchParams.get("story_fbid")?.trim();
        const pageId = parsed.searchParams.get("id")?.trim();
        if (storyFbid && pageId) {
            const minimal = new URL("https://www.facebook.com/permalink.php");
            minimal.searchParams.set("story_fbid", storyFbid);
            minimal.searchParams.set("id", pageId);
            add(minimal.toString());
            add(`https://facebook.com/permalink.php?story_fbid=${encodeURIComponent(storyFbid)}&id=${encodeURIComponent(pageId)}`);
        }
    } catch {
        // ignore invalid URL
    }
    return out;
}

async function metaGraphIdFromPublicUrlOnce(
    graphRoot: string,
    accessToken: string,
    publicUrl: string
): Promise<string | null> {
    const trimmed = publicUrl.trim();
    if (!trimmed) return null;
    const encToken = encodeURIComponent(accessToken);
    const encUrl = encodeURIComponent(trimmed);
    const res = await fetch(`${graphRoot}/?id=${encUrl}&access_token=${encToken}`);
    const json = (await res.json()) as GraphIdLookupJson;
    throwIfMetaGraphInvalidAccessToken(json);
    if (!res.ok || json.error) return null;
    const id = json.id?.trim();
    if (!id) return null;
    if (id.startsWith("http://") || id.startsWith("https://")) return null;
    return id;
}

/** Resolves a public post URL to a Graph object id (Page post, Instagram media, etc.). */
export async function metaGraphIdFromPublicUrl(
    graphRoot: string,
    accessToken: string,
    publicUrl: string
): Promise<string | null> {
    for (const candidate of metaGraphPublicUrlLookupCandidates(publicUrl)) {
        const id = await metaGraphIdFromPublicUrlOnce(graphRoot, accessToken, candidate);
        if (id) return id;
    }
    return null;
}