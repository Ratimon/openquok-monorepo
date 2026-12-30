import type { LaunchShowcaseMediaKind, ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";
import {
    instagramPermalinksReferToSamePost,
    isInstagramGraphMediaId,
} from "../../../utils/launchShowcase/instagramLaunchShowcasePermalink";
import { instagramPreviewSourceUrlFromMediaRow } from "../../../utils/launchShowcase/instagramPreviewSourceUrl";
import { showcaseMetricsFromAnalytics } from "../../../utils/launchShowcase/launchShowcaseIngest";
import { metaFacebookGraphRoot, metaInstagramGraphRoot } from "../meta/metaGraphApi";
import { metaGraphIdFromPublicUrl } from "../meta/metaGraphPublicUrlLookup";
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
    media_url?: string;
    thumbnail_url?: string;
};

type IgListJson = {
    data?: IgMediaRow[];
    paging?: { next?: string };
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
        previewSourceUrl: instagramPreviewSourceUrlFromMediaRow(row),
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
    const fields =
        "id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count,media_url,thumbnail_url";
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

async function fetchInstagramOwnedPostByGraphMediaId(input: {
    accessToken: string;
    igUserId: string;
    mediaId: string;
    providerIdentifier: string;
}): Promise<ShowcaseOwnedPost | null> {
    const mediaId = input.mediaId.trim();
    if (!isInstagramGraphMediaId(mediaId)) return null;

    const graphRoot = instagramGraphRootForProvider(input.providerIdentifier);
    const fields =
        "id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count,owner,media_url,thumbnail_url";
    const enc = encodeURIComponent(input.accessToken);
    const json = (await graphGetJson(
        `${graphRoot}/${encodeURIComponent(mediaId)}?fields=${fields}&access_token=${enc}`
    )) as IgMediaRow & { owner?: { id?: string } };

    if (!json.id?.trim() || isInstagramStory(json)) return null;
    const ownerId = json.owner?.id?.trim();
    if (ownerId && ownerId !== input.igUserId.trim()) return null;
    return rowToOwned(graphRoot, input.accessToken, json);
}

async function scanInstagramMediaFeedForPermalink(input: {
    accessToken: string;
    igUserId: string;
    providerIdentifier: string;
    permalinkUrl: string;
    resolvedMediaId: string | null;
    maxPages?: number;
}): Promise<ShowcaseOwnedPost | null> {
    const permalink = input.permalinkUrl.trim();
    if (!permalink) return null;

    const graphRoot = instagramGraphRootForProvider(input.providerIdentifier);
    const fields =
        "id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count,media_url,thumbnail_url";
    const enc = encodeURIComponent(input.accessToken);
    const maxPages = Math.min(Math.max(input.maxPages ?? 10, 1), 20);
    let nextUrl: string | null =
        `${graphRoot}/${encodeURIComponent(input.igUserId)}/media?fields=${fields}&limit=50&access_token=${enc}`;
    const resolvedId = input.resolvedMediaId?.trim() || null;
    let pages = 0;

    while (nextUrl && pages < maxPages) {
        const json = (await graphGetJson(nextUrl)) as IgListJson;
        const rows = json.data ?? [];
        for (const row of rows) {
            if (isInstagramStory(row)) continue;
            const rowId = row.id?.trim() ?? "";
            const permalinkMatch =
                Boolean(row.permalink) && instagramPermalinksReferToSamePost(permalink, row.permalink!);
            const graphIdMatch = Boolean(resolvedId && rowId && rowId === resolvedId);
            if (!permalinkMatch && !graphIdMatch) continue;
            const owned = await rowToOwned(graphRoot, input.accessToken, row);
            if (owned) return owned;
        }
        nextUrl = json.paging?.next?.trim() || null;
        pages += 1;
    }

    return null;
}

async function findInstagramOwnedPostByPermalinkUrl(input: {
    accessToken: string;
    igUserId: string;
    providerIdentifier: string;
    permalinkUrl: string;
    maxPages?: number;
}): Promise<ShowcaseOwnedPost | null> {
    const permalink = input.permalinkUrl.trim();
    if (!permalink) return null;

    const graphRoot = instagramGraphRootForProvider(input.providerIdentifier);
    let resolvedMediaId: string | null = null;
    try {
        resolvedMediaId = await metaGraphIdFromPublicUrl(graphRoot, input.accessToken, permalink);
    } catch {
        resolvedMediaId = null;
    }
    if (resolvedMediaId && isInstagramGraphMediaId(resolvedMediaId)) {
        const direct = await fetchInstagramOwnedPostByGraphMediaId({
            accessToken: input.accessToken,
            igUserId: input.igUserId,
            mediaId: resolvedMediaId,
            providerIdentifier: input.providerIdentifier,
        });
        if (direct) return direct;
    }

    return scanInstagramMediaFeedForPermalink({
        accessToken: input.accessToken,
        igUserId: input.igUserId,
        providerIdentifier: input.providerIdentifier,
        permalinkUrl: permalink,
        resolvedMediaId,
        maxPages: input.maxPages,
    });
}

export async function fetchInstagramOwnedPostById(input: {
    accessToken: string;
    igUserId: string;
    mediaId: string;
    providerIdentifier: string;
    permalinkUrl?: string | null;
}): Promise<ShowcaseOwnedPost | null> {
    const permalinkUrl = input.permalinkUrl?.trim() || null;

    if (permalinkUrl) {
        const fromPermalink = await findInstagramOwnedPostByPermalinkUrl({
            accessToken: input.accessToken,
            igUserId: input.igUserId,
            providerIdentifier: input.providerIdentifier,
            permalinkUrl,
        });
        if (fromPermalink) return fromPermalink;
    }

    return fetchInstagramOwnedPostByGraphMediaId({
        accessToken: input.accessToken,
        igUserId: input.igUserId,
        mediaId: input.mediaId,
        providerIdentifier: input.providerIdentifier,
    });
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