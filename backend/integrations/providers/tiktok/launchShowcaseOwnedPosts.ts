import type { ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { showcaseMetricsFromAnalytics } from "../../../utils/launchShowcase/launchShowcaseIngest";
import { tiktokPreviewSourceUrlFromCover } from "../../../utils/launchShowcase/tiktokPreviewSourceUrl";
import {
    buildTiktokPostAnalyticsRows,
    listTiktokVideos,
    queryTiktokVideoMetrics,
    queryTiktokVideosById,
    tiktokAnalyticsToday,
    type TiktokListedVideo,
    type TiktokQueriedVideo,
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

function tiktokPublishedAtFromCreateTime(create_time?: number): string {
    if (create_time != null && Number.isFinite(create_time) && create_time > 0) {
        return new Date(create_time * 1000).toISOString();
    }
    return new Date().toISOString();
}

function tiktokCaptionFromVideo(video: Pick<TiktokListedVideo & TiktokQueriedVideo, "title" | "video_description">) {
    const fromDescription = video.video_description?.trim();
    if (fromDescription) return fromDescription;
    return video.title?.trim() ?? "";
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
        const caption = tiktokCaptionFromVideo(video);
        const publishedAt = tiktokPublishedAtFromCreateTime(video.create_time);
        return [
            {
                externalId: id,
                postUrl: tiktokVideoUrl(id, input.username ?? undefined),
                title: caption || null,
                caption,
                publishedAt,
                mediaKind: "video" as const,
                previewSourceUrl: tiktokPreviewSourceUrlFromCover(video.cover_image_url),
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
    const queried = await queryTiktokVideosById(input.accessToken, [videoId]);
    const video = queried[0];
    if (!video) return null;

    const caption = tiktokCaptionFromVideo(video);
    return {
        externalId: videoId,
        postUrl: tiktokVideoUrl(videoId, input.username ?? undefined),
        title: caption || null,
        caption,
        publishedAt: tiktokPublishedAtFromCreateTime(video.create_time),
        mediaKind: "video",
        previewSourceUrl: tiktokPreviewSourceUrlFromCover(video.cover_image_url),
        metrics: metricsToShowcase(video),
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