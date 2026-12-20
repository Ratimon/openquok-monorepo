import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";

type GraphIdLookupJson = {
    id?: string;
    error?: { message?: string; code?: number };
};

/** Resolves a public post URL to a Graph object id (Page post, Instagram media, etc.). */
export async function metaGraphIdFromPublicUrl(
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
    return id || null;
}