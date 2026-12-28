import type { TwitterApi } from "twitter-api-v2";

import type { LaunchShowcaseMediaKind, ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { xPublicMetricsToShowcase } from "../../../utils/launchShowcase/launchShowcaseIngest";
import { createXUserClient, xReleaseUrl } from "./xCommon";
import { withXErrorMapping } from "./xErrors";

function resolveXMediaKind(tweet: {
    attachments?: { media_keys?: string[] };
}): LaunchShowcaseMediaKind {
    const keys = tweet.attachments?.media_keys;
    if (!keys?.length) return "text";
    return "image";
}

/**
 * Lists recent tweets authored by the connected X user (user-context timeline).
 * Includes public_metrics for import validation and first snapshots.
 */
export async function listXOwnedPosts(input: {
    accessToken: string;
    userId: string;
    maxResults?: number;
}): Promise<ShowcaseOwnedPost[]> {
    const client = createXUserClient(input.accessToken);
    return withXErrorMapping(() => fetchXOwnedPosts(client, input.userId, input.maxResults ?? 100));
}

async function fetchXOwnedPosts(
    client: TwitterApi,
    userId: string,
    maxResults: number
): Promise<ShowcaseOwnedPost[]> {
    const timeline = await client.v2.userTimeline(userId, {
        max_results: Math.min(Math.max(maxResults, 5), 100),
        exclude: ["retweets", "replies"],
        "tweet.fields": ["public_metrics", "created_at", "text", "attachments"],
        expansions: ["attachments.media_keys"],
        "media.fields": ["type"],
    });

    const mediaTypeByKey = new Map<string, string>();
    const includesMedia = timeline.includes?.media;
    if (includesMedia) {
        for (const m of includesMedia) {
            if (m.media_key && m.type) mediaTypeByKey.set(m.media_key, m.type);
        }
    }

    const out: ShowcaseOwnedPost[] = [];
    for await (const tweet of timeline) {
        const id = tweet.id;
        if (!id) continue;
        const caption = tweet.text ?? "";
        const publishedAt = tweet.created_at ? new Date(tweet.created_at).toISOString() : new Date().toISOString();
        let mediaKind = resolveXMediaKind(tweet);
        const mediaKeys = tweet.attachments?.media_keys ?? [];
        if (mediaKeys.some((k) => mediaTypeByKey.get(k) === "video")) {
            mediaKind = "video";
        }

        const metrics = xPublicMetricsToShowcase(tweet.public_metrics ?? {});
        out.push({
            externalId: id,
            postUrl: xReleaseUrl("", id),
            title: null,
            caption,
            publishedAt,
            mediaKind,
            metrics,
        });
    }
    return out;
}

export async function fetchXOwnedPostById(input: {
    accessToken: string;
    userId: string;
    tweetId: string;
}): Promise<ShowcaseOwnedPost | null> {
    const client = createXUserClient(input.accessToken);
    return withXErrorMapping(async () => {
        const tweet = await client.v2.singleTweet(input.tweetId, {
            "tweet.fields": ["public_metrics", "created_at", "text", "attachments", "author_id"],
            expansions: ["attachments.media_keys"],
            "media.fields": ["type"],
        });
        const data = tweet.data;
        if (!data?.id) return null;
        if (data.author_id && data.author_id !== input.userId) return null;

        let mediaKind: LaunchShowcaseMediaKind = resolveXMediaKind(data);
        const includesMedia = tweet.includes?.media ?? [];
        if (includesMedia.some((m) => m.type === "video")) mediaKind = "video";
        else if (includesMedia.some((m) => m.type === "photo")) mediaKind = "image";

        return {
            externalId: data.id,
            postUrl: xReleaseUrl("", data.id),
            title: null,
            caption: data.text ?? "",
            publishedAt: data.created_at ? new Date(data.created_at).toISOString() : new Date().toISOString(),
            mediaKind,
            metrics: xPublicMetricsToShowcase(data.public_metrics ?? {}),
        };
    });
}

export async function fetchXShowcaseMetrics(accessToken: string, tweetId: string) {
    const client = createXUserClient(accessToken);
    return withXErrorMapping(async () => {
        const tweet = await client.v2.singleTweet(tweetId, {
            "tweet.fields": ["public_metrics"],
        });
        return xPublicMetricsToShowcase(tweet.data.public_metrics ?? {});
    });
}