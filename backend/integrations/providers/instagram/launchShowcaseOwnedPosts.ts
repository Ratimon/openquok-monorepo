import type { LaunchShowcaseMediaKind, ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";
import { showcaseMetricsFromAnalytics } from "../../../utils/launchShowcase/launchShowcaseIngest";
import { metaFacebookGraphRoot, metaInstagramGraphRoot } from "../meta/metaGraphApi";
import { fetchInstagramMediaInsights } from "./instagramInsightsAnalytics";

type IgMediaRow = {
    id?: string;
    caption?: string;
    media_type?: string;
    media_product_type?: string;
    timestamp?: string;
    permalink?: string;
    like_count?: number;
    comments_count?: number;
};

type IgListJson = {
    data?: IgMediaRow[];
    error?: { message?: string };
};

export function instagramGraphRootForProvider(providerIdentifier: string): string {
    const id = providerIdentifier.trim().toLowerCase();
    if (id === "instagram-standalone") return metaInstagramGraphRoot();
    return metaFacebookGraphRoot();
}

function isInstagramStory(row: IgMediaRow): boolean {
    const product = (row.media_product_type ?? "").toUpperCase();
    return product === "STORY";
}

function instagramMediaKind(row: IgMediaRow): LaunchShowcaseMediaKind {
    const type = (row.media_type ?? "").toUpperCase();
    if (type === "VIDEO" || type === "REELS") return "video";
    if (type === "IMAGE" || type === "CAROUSEL_ALBUM") return "image";
    return "text";
}

async function graphGetJson(url: string): Promise<Record<string, unknown>> {
    const res = await fetch(url);
    const json = (await res.json()) as Record<string, unknown> & { error?: { message?: string } };
    throwIfMetaGraphInvalidAccessToken(json);
    if (json.error?.message) {
        throw new Error(String(json.error.message));
    }
    return json;
}

async function mediaMetrics(
    graphRoot: string,
    accessToken: string,
    mediaId: string,
    row: IgMediaRow
): Promise<ShowcaseOwnedPost["metrics"]> {
    try {
        const analytics = await fetchInstagramMediaInsights(graphRoot, mediaId, accessToken);
        if (analytics.length) return showcaseMetricsFromAnalytics(analytics);
    } catch {
        // fall through to public counts
    }
    return {
        viewCount: null,
        likeCount: row.like_count ?? null,
        commentCount: row.comments_count ?? null,
        shareCount: null,
    };
}

async function rowToOwned(
    graphRoot: string,
    accessToken: string,
    row: IgMediaRow
): Promise<ShowcaseOwnedPost | null> {
    const id = row.id?.trim();
    if (!id || isInstagramStory(row)) return null;
    const caption = row.caption?.trim() ?? "";
    const publishedAt = row.timestamp
        ? new Date(row.timestamp).toISOString()
        : new Date().toISOString();
    const metrics = await mediaMetrics(graphRoot, accessToken, id, row);
    return {
        externalId: id,
        postUrl: row.permalink?.trim() || `https://www.instagram.com/p/${id}/`,
        title: null,
        caption,
        publishedAt,
        mediaKind: instagramMediaKind(row),
        metrics,
    };
}

/** Lists professional Instagram media (excludes stories). */
export async function listInstagramOwnedPosts(input: {
    accessToken: string;
    igUserId: string;
    providerIdentifier: string;
    maxResults?: number;
}): Promise<ShowcaseOwnedPost[]> {
    const graphRoot = instagramGraphRootForProvider(input.providerIdentifier);
    const limit = Math.min(Math.max(input.maxResults ?? 50, 1), 50);
    const fields = "id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count";
    const enc = encodeURIComponent(input.accessToken);
    const json = (await graphGetJson(
        `${graphRoot}/${encodeURIComponent(input.igUserId)}/media?fields=${fields}&limit=${limit}&access_token=${enc}`
    )) as IgListJson;

    const rows = (json.data ?? []).filter((row) => !isInstagramStory(row));
    const out: ShowcaseOwnedPost[] = [];
    for (const row of rows) {
        const owned = await rowToOwned(graphRoot, input.accessToken, row);
        if (owned) out.push(owned);
    }
    return out;
}

export async function fetchInstagramOwnedPostById(input: {
    accessToken: string;
    igUserId: string;
    mediaId: string;
    providerIdentifier: string;
}): Promise<ShowcaseOwnedPost | null> {
    const graphRoot = instagramGraphRootForProvider(input.providerIdentifier);
    const fields = "id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count,owner";
    const enc = encodeURIComponent(input.accessToken);
    const json = (await graphGetJson(
        `${graphRoot}/${encodeURIComponent(input.mediaId)}?fields=${fields}&access_token=${enc}`
    )) as IgMediaRow & { owner?: { id?: string } };

    if (!json.id?.trim() || isInstagramStory(json)) return null;
    const ownerId = json.owner?.id?.trim();
    if (ownerId && ownerId !== input.igUserId.trim()) return null;
    return rowToOwned(graphRoot, input.accessToken, json);
}

export async function fetchInstagramShowcaseMetrics(
    accessToken: string,
    mediaId: string,
    providerIdentifier: string
) {
    const graphRoot = instagramGraphRootForProvider(providerIdentifier);
    const analytics = await fetchInstagramMediaInsights(graphRoot, mediaId, accessToken);
    return showcaseMetricsFromAnalytics(analytics);
}