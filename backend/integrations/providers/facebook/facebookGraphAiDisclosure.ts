import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";
import { metaFacebookGraphRoot } from "../meta/metaGraphApi.js";

/**
 * Sets or clears Meta's AI-generated self-disclosure on an existing Page post (Graph API v27+).
 * @see https://developers.facebook.com/docs/graph-api/reference/page-post/
 */
export async function applyFacebookPagePostAiDisclosure(
    pagePostId: string,
    accessToken: string,
    isAiGenerated: boolean
): Promise<void> {
    const id = pagePostId.trim();
    if (!id) throw new Error("Facebook Page post id is empty");

    const enc = encodeURIComponent(accessToken);
    const res = await fetch(`${metaFacebookGraphRoot()}/${id}?access_token=${enc}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_ai_generated: isAiGenerated }),
    });
    const json = (await res.json()) as Record<string, unknown> & {
        error?: { message?: string };
        success?: boolean;
    };
    throwIfMetaGraphInvalidAccessToken(json);
    if (json.error?.message) {
        throw new Error(`Facebook AI disclosure: ${json.error.message}`);
    }
    if (json.success !== true && !json.error) {
        throw new Error("Facebook AI disclosure: update did not succeed");
    }
}

/** Normalizes video `post_id` from Graph into a `{page}_{post}` id when possible. */
export function normalizeFacebookPagePostId(
    pageId: string,
    postIdFromVideo: string | undefined,
    fallbackId: string
): string {
    const raw = (postIdFromVideo ?? fallbackId).trim();
    if (!raw) return fallbackId;
    if (raw.includes("_")) return raw;
    const page = pageId.trim();
    if (page && /^\d+$/.test(raw)) return `${page}_${raw}`;
    return raw;
}