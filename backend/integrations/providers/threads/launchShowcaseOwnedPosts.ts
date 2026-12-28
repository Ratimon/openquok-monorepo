import type { LaunchShowcaseMediaKind, ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";
import { showcaseMetricsFromAnalytics } from "../../../utils/launchShowcase/launchShowcaseIngest";

const GRAPH = "https://graph.threads.net/v1.0";

type ThreadsMediaRow = {
    id?: string;
    text?: string;
    timestamp?: string;
    media_type?: string;
    media_product_type?: string;
    permalink?: string;
};

type ThreadsListJson = {
    data?: ThreadsMediaRow[];
    error?: { message?: string };
};

function threadsMediaKind(row: ThreadsMediaRow): LaunchShowcaseMediaKind {
    const type = (row.media_type ?? "").toUpperCase();
    if (type.includes("VIDEO")) return "video";
    if (type.includes("IMAGE")) return "image";
    const text = row.text?.trim() ?? "";
    return text ? "text" : "image";
}

function isThreadsStory(row: ThreadsMediaRow): boolean {
    const product = (row.media_product_type ?? "").toUpperCase();
    return product.includes("STORY");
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

async function fetchThreadInsights(accessToken: string, mediaId: string) {
    const res = await fetch(
        `${GRAPH}/${encodeURIComponent(mediaId)}/insights?metric=views,likes,replies,reposts,quotes&access_token=${encodeURIComponent(accessToken)}`
    );
    const json = (await res.json()) as {
        data?: Array<{
            name?: string;
            values?: Array<{ value?: number }>;
            total_value?: { value?: number };
        }>;
        error?: { message?: string };
    };
    throwIfMetaGraphInvalidAccessToken(json);
    if (!res.ok || json.error || !json.data?.length) {
        return showcaseMetricsFromAnalytics([]);
    }

    const today = new Date().toISOString().slice(0, 10);
    const analytics = [];
    for (const metric of json.data) {
        const value = metric.values?.[0]?.value ?? metric.total_value?.value;
        if (value === undefined) continue;
        let label = "";
        switch (metric.name) {
            case "views":
                label = "Views";
                break;
            case "likes":
                label = "Likes";
                break;
            case "replies":
                label = "Replies";
                break;
            case "reposts":
                label = "Reposts";
                break;
            case "quotes":
                label = "Quotes";
                break;
            default:
                break;
        }
        if (!label) continue;
        analytics.push({
            label,
            percentageChange: 0,
            data: [{ total: String(value), date: today }],
        });
    }
    return showcaseMetricsFromAnalytics(analytics);
}

function rowToOwned(row: ThreadsMediaRow, metrics: ShowcaseOwnedPost["metrics"]): ShowcaseOwnedPost | null {
    const id = row.id?.trim();
    if (!id || isThreadsStory(row)) return null;
    const caption = row.text?.trim() ?? "";
    const publishedAt = row.timestamp
        ? new Date(row.timestamp).toISOString()
        : new Date().toISOString();
    return {
        externalId: id,
        postUrl: row.permalink?.trim() || `https://www.threads.net/post/${id}`,
        title: null,
        caption,
        publishedAt,
        mediaKind: threadsMediaKind(row),
        metrics,
    };
}

/** Lists the connected Threads user's published media. */
export async function listThreadsOwnedPosts(input: {
    accessToken: string;
    threadsUserId: string;
    maxResults?: number;
}): Promise<ShowcaseOwnedPost[]> {
    const limit = Math.min(Math.max(input.maxResults ?? 50, 1), 50);
    const fields = "id,text,timestamp,media_type,media_product_type,permalink";
    const enc = encodeURIComponent(input.accessToken);
    const json = (await graphGetJson(
        `${GRAPH}/${encodeURIComponent(input.threadsUserId)}/threads?fields=${fields}&limit=${limit}&access_token=${enc}`
    )) as ThreadsListJson;

    const out: ShowcaseOwnedPost[] = [];
    for (const row of json.data ?? []) {
        if (isThreadsStory(row)) continue;
        const id = row.id?.trim();
        if (!id) continue;
        const metrics = await fetchThreadInsights(input.accessToken, id);
        const owned = rowToOwned(row, metrics);
        if (owned) out.push(owned);
    }
    return out;
}

export async function fetchThreadsOwnedPostById(input: {
    accessToken: string;
    threadsUserId: string;
    mediaId: string;
}): Promise<ShowcaseOwnedPost | null> {
    const fields = "id,text,timestamp,media_type,media_product_type,permalink";
    const enc = encodeURIComponent(input.accessToken);
    const json = (await graphGetJson(
        `${GRAPH}/${encodeURIComponent(input.mediaId)}?fields=${fields}&access_token=${enc}`
    )) as ThreadsMediaRow;

    if (!json.id?.trim() || isThreadsStory(json)) return null;
    const metrics = await fetchThreadInsights(input.accessToken, json.id);
    return rowToOwned(json, metrics);
}

export async function fetchThreadsShowcaseMetrics(accessToken: string, mediaId: string) {
    return fetchThreadInsights(accessToken, mediaId);
}