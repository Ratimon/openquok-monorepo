import { google } from "googleapis";

import type { ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { youtubeStatisticsToShowcase } from "../../../utils/launchShowcase/launchShowcaseIngest";
import { youtubePreviewSourceUrlFromThumbnails } from "../../../utils/launchShowcase/youtubePreviewSourceUrl";

function youtubeVideoUrl(videoId: string): string {
    return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

function createYoutubeClient(accessToken: string) {
    const oauth2 = new google.auth.OAuth2();
    oauth2.setCredentials({ access_token: accessToken });
    return google.youtube({ version: "v3", auth: oauth2 });
}

async function resolveUploadsPlaylistId(youtube: ReturnType<typeof google.youtube>, channelId: string): Promise<string | null> {
    const res = await youtube.channels.list({
        part: ["contentDetails"],
        id: [channelId],
        maxResults: 1,
    });
    return res.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads ?? null;
}

/**
 * Lists public uploads on the connected YouTube channel (uploads playlist + videos.list statistics).
 */
export async function listYoutubeOwnedPosts(input: {
    accessToken: string;
    channelId: string;
    maxResults?: number;
}): Promise<ShowcaseOwnedPost[]> {
    const youtube = createYoutubeClient(input.accessToken);
    const playlistId = await resolveUploadsPlaylistId(youtube, input.channelId);
    if (!playlistId) return [];

    const maxResults = Math.min(Math.max(input.maxResults ?? 50, 1), 50);
    const playlistRes = await youtube.playlistItems.list({
        part: ["snippet", "contentDetails"],
        playlistId,
        maxResults,
    });

    const videoIds = (playlistRes.data.items ?? [])
        .map((item) => item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId)
        .filter((id): id is string => Boolean(id?.trim()));

    if (videoIds.length === 0) return [];

    const videosRes = await youtube.videos.list({
        part: ["snippet", "statistics"],
        id: videoIds,
    });

    return (videosRes.data.items ?? []).flatMap((video) => {
        const id = video.id?.trim();
        if (!id) return [];
        const snippet = video.snippet;
        const publishedAt = snippet?.publishedAt
            ? new Date(snippet.publishedAt).toISOString()
            : new Date().toISOString();
        return [
            {
                externalId: id,
                postUrl: youtubeVideoUrl(id),
                title: snippet?.title ?? null,
                caption: snippet?.description ?? snippet?.title ?? "",
                publishedAt,
                mediaKind: "video" as const,
                metrics: youtubeStatisticsToShowcase(video.statistics ?? {}),
                previewSourceUrl: youtubePreviewSourceUrlFromThumbnails(snippet?.thumbnails ?? undefined),
            },
        ];
    });
}

export async function fetchYoutubeOwnedPostById(input: {
    accessToken: string;
    channelId: string;
    videoId: string;
}): Promise<ShowcaseOwnedPost | null> {
    const youtube = createYoutubeClient(input.accessToken);
    const res = await youtube.videos.list({
        part: ["snippet", "statistics"],
        id: [input.videoId.trim()],
    });
    const video = res.data.items?.[0];
    if (!video?.id) return null;
    const ownerChannelId = video.snippet?.channelId?.trim();
    if (ownerChannelId && ownerChannelId !== input.channelId.trim()) return null;
    const snippet = video.snippet;
    const publishedAt = snippet?.publishedAt
        ? new Date(snippet.publishedAt).toISOString()
        : new Date().toISOString();
    return {
        externalId: video.id,
        postUrl: youtubeVideoUrl(video.id),
        title: snippet?.title ?? null,
        caption: snippet?.description ?? snippet?.title ?? "",
        publishedAt,
        mediaKind: "video",
        metrics: youtubeStatisticsToShowcase(video.statistics ?? {}),
        previewSourceUrl: youtubePreviewSourceUrlFromThumbnails(snippet?.thumbnails ?? undefined),
    };
}

export async function fetchYoutubeShowcaseMetrics(accessToken: string, channelId: string, videoId: string) {
    const post = await fetchYoutubeOwnedPostById({ accessToken, channelId, videoId });
    return post?.metrics ?? youtubeStatisticsToShowcase({});
}