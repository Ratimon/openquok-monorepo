import type { ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { showcaseMetricsFromAnalytics } from "../../../utils/launchShowcase/launchShowcaseIngest";
import {
    buildTiktokPostAnalyticsRows,
    listTiktokVideos,
    queryTiktokVideoMetrics,
    tiktokAnalyticsToday,
} from "./tiktokVideoApi";

function tiktokVideoUrl(videoId: string, title?: string): string {
    if (title?.trim()) {
        const handle = title.replace(/^@/, "").trim();
        if (handle) {
            return `https://www.tiktok.com/@${encodeURIComponent(handle)}/video/${encodeURIComponent(videoId)}`;
        }
    }
    return `https://www.tiktok.com/video/${encodeURIComponent(videoId)}`;
}

function metricsToShowcase(metrics: {
    view_count?: number;
    like_count?: number;
    comment_count?: number;
    share_count?: number;
}) {
    return showcaseMetricsFromAnalytics(
        buildTiktokPostAnalyticsRows(
            {
                id: "video",
                view_count: metrics.view_count,
                like_count: metrics.like_count,
                comment_count: metrics.comment_count,
                share_count: metrics.share_count,
            },
            tiktokAnalyticsToday()
        )
    );
}

/** Lists public TikTok videos on the connected account (`video.list`). */
export async function listTiktokOwnedPosts(input: {
    accessToken: string;
    username?: string | null;
    maxResults?: number;
}): Promise<ShowcaseOwnedPost[]> {
    const maxCount = Math.min(Math.max(input.maxResults ?? 20, 1), 20);
    const listed = await listTiktokVideos(input.accessToken, {
        fields: "id,title,cover_image_url,create_time",
        maxCount,
    });
    if (!listed.length) return [];

    const metricsRows = await queryTiktokVideoMetrics(
        input.accessToken,
        listed.map((v) => v.id)
    );
    const metricsById = new Map(metricsRows.map((m) => [m.id, m]));

    return listed.flatMap((video) => {
        const id = video.id.trim();
        if (!id) return [];
        const metrics = metricsById.get(id);
        const publishedAt = new Date().toISOString();
        const caption = video.title?.trim() ?? "";
        return [
            {
                externalId: id,
                postUrl: tiktokVideoUrl(id, input.username ?? undefined),
                title: caption || null,
                caption,
                publishedAt,
                mediaKind: "video" as const,
                metrics: metricsToShowcase(metrics ?? {}),
            },
        ];
    });
}

export async function fetchTiktokOwnedPostById(input: {
    accessToken: string;
    videoId: string;
    username?: string | null;
}): Promise<ShowcaseOwnedPost | null> {
    const videoId = input.videoId.trim();
    if (!videoId) return null;
    const metricsRows = await queryTiktokVideoMetrics(input.accessToken, [videoId]);
    const metrics = metricsRows[0];
    if (!metrics) return null;

    const caption = "";
    return {
        externalId: videoId,
        postUrl: tiktokVideoUrl(videoId, input.username ?? undefined),
        title: null,
        caption,
        publishedAt: new Date().toISOString(),
        mediaKind: "video",
        metrics: metricsToShowcase(metrics),
    };
}

export async function fetchTiktokShowcaseMetrics(accessToken: string, videoId: string) {
    const metricsRows = await queryTiktokVideoMetrics(accessToken, [videoId.trim()]);
    const first = metricsRows[0];
    if (!first) {
        return { viewCount: null, likeCount: null, commentCount: null, shareCount: null };
    }
    return metricsToShowcase(first);
}