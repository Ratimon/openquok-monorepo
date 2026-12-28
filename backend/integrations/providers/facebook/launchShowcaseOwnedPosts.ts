import dayjs from "dayjs";

import type { LaunchShowcaseMediaKind, ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";
import { facebookEngagementToShowcase } from "../../../utils/launchShowcase/launchShowcaseIngest";
import { metaFacebookGraphRoot } from "../meta/metaGraphApi";
import { FACEBOOK_INSIGHTS_GRAPH, mapFacebookPostInsightsResponse } from "./facebookInsightsAnalytics";

const GRAPH = metaFacebookGraphRoot();

type FbPostRow = {
    id?: string;
    message?: string;
    story?: string;
    created_time?: string;
    permalink_url?: string;
    shares?: { count?: number };
    comments?: { summary?: { total_count?: number } };
    reactions?: { summary?: { total_count?: number } };
    status_type?: string;
    attachments?: {
        data?: Array<{ media_type?: string; subattachments?: { data?: Array<{ media_type?: string }> } }>;
    };
};

type FbListJson = {
    data?: FbPostRow[];
    error?: { message?: string };
};

function isFacebookStoryShape(post: FbPostRow): boolean {
    const permalink = post.permalink_url?.toLowerCase() ?? "";
    if (permalink.includes("/stories/")) return true;
    const status = (post.status_type ?? "").toLowerCase();
    return status.includes("story");
}

function facebookMediaKind(post: FbPostRow): LaunchShowcaseMediaKind {
    const attachments = post.attachments?.data ?? [];
    const types = attachments.flatMap((a) => {
        const out = [a.media_type];
        for (const sub of a.subattachments?.data ?? []) {
            if (sub.media_type) out.push(sub.media_type);
        }
        return out;
    });
    if (types.some((t) => t === "video")) return "video";
    if (types.length > 0) return "image";
    const caption = (post.message ?? post.story ?? "").trim();
    return caption ? "text" : "image";
}

function rowToOwnedPost(post: FbPostRow, metricsViewCount: number | null): ShowcaseOwnedPost | null {
    const id = post.id?.trim();
    if (!id) return null;
    const caption = (post.message ?? post.story ?? "").trim();
    const publishedAt = post.created_time
        ? new Date(post.created_time).toISOString()
        : new Date().toISOString();
    const metrics = facebookEngagementToShowcase(
        {
            reactions: post.reactions?.summary?.total_count,
            comments: post.comments?.summary?.total_count,
            shares: post.shares?.count,
        },
        metricsViewCount
    );
    return {
        externalId: id,
        postUrl: post.permalink_url?.trim() || `https://www.facebook.com/${id}`,
        title: null,
        caption,
        publishedAt,
        mediaKind: facebookMediaKind(post),
        metrics,
    };
}

async function fetchPostViewCount(accessToken: string, postId: string): Promise<number | null> {
    const enc = encodeURIComponent(accessToken);
    const res = await fetch(
        `${FACEBOOK_INSIGHTS_GRAPH}/${encodeURIComponent(postId)}/insights?metric=post_total_media_view_unique&access_token=${enc}`
    );
    const json = (await res.json()) as Parameters<typeof mapFacebookPostInsightsResponse>[0];
    const rows = mapFacebookPostInsightsResponse(json, dayjs().format("YYYY-MM-DD"));
    const views = rows.find((r) => r.label === "Views")?.data?.[0]?.total;
    if (views == null || views === "") return null;
    const n = Number(views);
    return Number.isFinite(n) ? n : null;
}

type GraphErrorBody = { error?: { message?: string; code?: number } };

async function graphGetJson<T>(url: string): Promise<T> {
    const res = await fetch(url);
    const json = (await res.json()) as T & GraphErrorBody;
    throwIfMetaGraphInvalidAccessToken(json);
    if (json.error?.message) {
        throw new Error(json.error.message);
    }
    return json;
}

/** Lists Page published posts (not personal profiles or stories). */
export async function listFacebookOwnedPosts(input: {
    accessToken: string;
    pageId: string;
    maxResults?: number;
}): Promise<ShowcaseOwnedPost[]> {
    const limit = Math.min(Math.max(input.maxResults ?? 50, 1), 50);
    const fields = [
        "id",
        "message",
        "story",
        "created_time",
        "permalink_url",
        "shares",
        "comments.summary(true)",
        "reactions.summary(true)",
        "status_type",
        "attachments{media_type,subattachments}",
    ].join(",");
    const enc = encodeURIComponent(input.accessToken);
    const json = await graphGetJson<FbListJson>(
        `${GRAPH}/${encodeURIComponent(input.pageId)}/published_posts?fields=${fields}&limit=${limit}&access_token=${enc}`
    );

    const candidates = (json.data ?? []).filter((post) => !isFacebookStoryShape(post));
    const out: ShowcaseOwnedPost[] = [];

    await Promise.all(
        candidates.map(async (post) => {
            const id = post.id?.trim();
            if (!id) return;
            let viewCount: number | null = null;
            try {
                viewCount = await fetchPostViewCount(input.accessToken, id);
            } catch {
                viewCount = null;
            }
            const owned = rowToOwnedPost(post, viewCount);
            if (owned) out.push(owned);
        })
    );

    out.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
    return out;
}

export async function fetchFacebookOwnedPostById(input: {
    accessToken: string;
    pageId: string;
    postId: string;
}): Promise<ShowcaseOwnedPost | null> {
    const fields = [
        "id",
        "message",
        "story",
        "created_time",
        "permalink_url",
        "shares",
        "comments.summary(true)",
        "reactions.summary(true)",
        "status_type",
        "attachments{media_type,subattachments}",
        "from",
    ].join(",");
    const enc = encodeURIComponent(input.accessToken);
    const json = await graphGetJson<FbPostRow & { from?: { id?: string } }>(
        `${GRAPH}/${encodeURIComponent(input.postId)}?fields=${fields}&access_token=${enc}`
    );

    if (!json.id?.trim()) return null;
    if (isFacebookStoryShape(json)) return null;
    const authorId = json.from?.id?.trim();
    if (authorId && authorId !== input.pageId.trim()) return null;

    let viewCount: number | null = null;
    try {
        viewCount = await fetchPostViewCount(input.accessToken, json.id);
    } catch {
        viewCount = null;
    }
    return rowToOwnedPost(json, viewCount);
}

export async function fetchFacebookShowcaseMetrics(accessToken: string, postId: string) {
    const enc = encodeURIComponent(accessToken);
    const res = await fetch(
        `${FACEBOOK_INSIGHTS_GRAPH}/${encodeURIComponent(postId)}/insights?metric=post_total_media_view_unique&access_token=${enc}`
    );
    const insightsJson = (await res.json()) as Parameters<typeof mapFacebookPostInsightsResponse>[0];
    const insightRows = mapFacebookPostInsightsResponse(insightsJson, dayjs().format("YYYY-MM-DD"));
    const viewCount =
        insightRows.find((r) => r.label === "Views")?.data?.[0]?.total != null
            ? Number(insightRows.find((r) => r.label === "Views")!.data[0]!.total)
            : null;

    const postJson = await graphGetJson<FbPostRow>(
        `${GRAPH}/${encodeURIComponent(postId)}?fields=shares,comments.summary(true),reactions.summary(true)&access_token=${enc}`
    );

    return facebookEngagementToShowcase(
        {
            reactions: postJson.reactions?.summary?.total_count,
            comments: postJson.comments?.summary?.total_count,
            shares: postJson.shares?.count,
        },
        viewCount != null && Number.isFinite(viewCount) ? viewCount : null
    );
}