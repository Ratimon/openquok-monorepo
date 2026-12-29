import dayjs from "dayjs";

import type { LaunchShowcaseMediaKind, ShowcaseOwnedPost } from "../../../data/types/launchShowcaseTypes";
import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";
import { facebookEngagementToShowcase } from "../../../utils/launchShowcase/launchShowcaseIngest";
import { metaFacebookGraphRoot } from "../meta/metaGraphApi";
import { metaGraphIdFromPublicUrl } from "../meta/metaGraphPublicUrlLookup";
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
        data?: Array<{
            media_type?: string;
            title?: string;
            description?: string;
            subattachments?: { data?: Array<{ media_type?: string; title?: string; description?: string }> };
        }>;
    };
    from?: { id?: string };
};

type FbPhotoRow = {
    id?: string;
    name?: string;
    created_time?: string;
    link?: string;
    from?: { id?: string };
    page_story_id?: string;
};

type FbVideoRow = {
    id?: string;
    title?: string;
    description?: string;
    created_time?: string;
    permalink_url?: string;
    from?: { id?: string };
};

type FbListJson = {
    data?: FbPostRow[];
    paging?: { next?: string };
    error?: GraphErrorPayload;
};

type GraphErrorPayload = {
    message?: string;
    error_user_msg?: string;
    code?: number;
};

type GraphErrorBody = { error?: GraphErrorPayload };

type GraphGetResult<T> =
    | { ok: true; data: T }
    | { ok: false; error: string; code?: number };

const FACEBOOK_POST_FIELDS = [
    "id",
    "message",
    "story",
    "created_time",
    "permalink_url",
    "shares",
    "comments.summary(true)",
    "reactions.summary(true)",
    "status_type",
    "attachments{media_type,title,description,subattachments}",
    "from",
].join(",");

const FACEBOOK_POST_FIELDS_WITHOUT_MESSAGE = [
    "id",
    "story",
    "created_time",
    "permalink_url",
    "shares",
    "comments.summary(true)",
    "reactions.summary(true)",
    "status_type",
    "attachments{media_type,title,description,subattachments}",
    "from",
].join(",");

const FACEBOOK_PHOTO_FIELDS = ["id", "name", "created_time", "link", "from", "page_story_id"].join(",");

const FACEBOOK_VIDEO_FIELDS = ["id", "title", "description", "created_time", "permalink_url", "from"].join(
    ","
);

export function isFacebookGraphNonExistingFieldError(message: string): boolean {
    const lower = message.toLowerCase();
    return lower.includes("nonexisting field") || message.includes("(#100)");
}

/** `story_fbid` value with original casing (required for some Graph node ids). */
export function facebookStoryFbidRawFromPermalinkUrl(url: string): string | null {
    try {
        const parsed = new URL(url.includes("://") ? url : `https://${url}`);
        const fbid = parsed.searchParams.get("story_fbid")?.trim();
        return fbid || null;
    } catch {
        return null;
    }
}

export function facebookStoryFbidFromPermalinkUrl(url: string): string | null {
    const raw = facebookStoryFbidRawFromPermalinkUrl(url);
    return raw ? raw.toLowerCase() : null;
}

const FACEBOOK_OG_URL_META_RE =
    /<meta[^>]+(?:property=["']og:url["'][^>]+content=["']([^"']+)["']|content=["']([^"']+)["'][^>]+property=["']og:url["'])[^>]*>/i;

/** Numeric story segment from `/{page}/posts/{id}` or `/{page}/posts/{slug}/{id}/` paths. */
export function facebookGraphStorySuffixFromPostUrl(url: string): string | null {
    try {
        const parsed = new URL(url.includes("://") ? url : `https://${url}`);
        const strictNumeric = parsed.pathname.match(/^\/(\d+)\/posts\/(\d+)\/?$/);
        if (strictNumeric?.[2]) return strictNumeric[2];
        const slugTrail = parsed.pathname.match(/^\/(\d+)\/posts\/[^/]+\/(\d+)\/?$/);
        if (slugTrail?.[2]) return slugTrail[2];
        const alternate = parsed.pathname.match(/^\/(\d+)\/posts\/(\d+)/);
        if (alternate?.[2]) return alternate[2];
        return null;
    } catch {
        return null;
    }
}

/**
 * Public `og:url` for pfbid permalinks when Graph `/?id=` returns the URL unchanged.
 * Only used for facebook.com post links; bounded response size and timeout.
 */
export async function facebookOpenGraphUrlFromPublicPage(pageUrl: string): Promise<string | null> {
    const trimmed = pageUrl.trim();
    if (!trimmed.toLowerCase().includes("facebook.com")) return null;
    const fetchUrl = trimmed.includes("://") ? trimmed : `https://${trimmed}`;
    try {
        const res = await fetch(fetchUrl, {
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (compatible; OpenQuok/1.0; +https://www.openquok.com)",
                Accept: "text/html",
            },
            redirect: "follow",
            signal: AbortSignal.timeout(12_000),
        });
        if (!res.ok) return null;
        const html = await res.text();
        if (html.length > 800_000) return null;
        const match = html.match(FACEBOOK_OG_URL_META_RE);
        const ogUrl = (match?.[1] ?? match?.[2])?.trim();
        if (!ogUrl || !ogUrl.includes("facebook.com")) return null;
        return ogUrl;
    } catch {
        return null;
    }
}

async function resolveFacebookPfbidPermalinkViaOpenGraph(input: {
    accessToken: string;
    pageId: string;
    permalinkUrl: string;
}): Promise<ShowcaseOwnedPost | null> {
    const ogUrl = await facebookOpenGraphUrlFromPublicPage(input.permalinkUrl);
    if (!ogUrl) return null;

    const storySuffix = facebookGraphStorySuffixFromPostUrl(ogUrl);
    const pageId = input.pageId.trim();
    if (storySuffix && pageId) {
        const graphPostId = `${pageId}_${storySuffix}`;
        const fromGraphId = await fetchOwnedPostForGraphNode({
            accessToken: input.accessToken,
            pageId,
            nodeId: graphPostId,
            permalinkUrl: input.permalinkUrl,
        });
        if (fromGraphId) return fromGraphId;
    }
    return null;
}

function facebookPfbidNeedleFromPermalinkUrl(url: string): string | null {
    const raw = facebookStoryFbidRawFromPermalinkUrl(url);
    if (raw?.toLowerCase().startsWith("pfbid")) {
        return raw.toLowerCase();
    }
    const match = url.match(/pfbid[A-Za-z0-9]+/i);
    return match ? match[0]!.toLowerCase() : null;
}

/** Legacy permalink shape `story_fbid=<numeric>&id=<page>` → Graph post id `page_numeric`. */
export function facebookLegacyStoryPostIdFromPermalinkUrl(url: string): string | null {
    try {
        const parsed = new URL(url.includes("://") ? url : `https://${url}`);
        const pageId = parsed.searchParams.get("id")?.trim();
        const storyFbid = parsed.searchParams.get("story_fbid")?.trim();
        if (!pageId || !storyFbid) return null;
        if (storyFbid.toLowerCase().startsWith("pfbid")) return null;
        return `${pageId}_${storyFbid}`;
    } catch {
        return null;
    }
}

export function facebookGraphPostIdsReferToSamePost(
    feedPostId: string,
    resolvedId: string,
    pageId: string
): boolean {
    const feed = feedPostId.trim();
    const resolved = resolvedId.trim();
    const page = pageId.trim();
    if (!feed || !resolved) return false;
    if (feed === resolved) return true;
    if (feed === `${page}_${resolved}`) return true;
    if (resolved === `${page}_${feed}`) return true;
    if (feed.includes("_") && resolved.includes("_")) {
        if (feed === resolved) return true;
        const feedSuffix = feed.slice(feed.indexOf("_") + 1);
        const resolvedSuffix = resolved.slice(resolved.indexOf("_") + 1);
        if (feedSuffix && feedSuffix === resolvedSuffix) return true;
    }
    return false;
}

/** Completed Facebook Page picker: `internal_id` is the Page, `root_internal_id` is the login user. */
export function isFacebookPageChannelIntegration(row: {
    provider_identifier: string;
    internal_id: string;
    root_internal_id?: string | null;
}): boolean {
    if (row.provider_identifier !== "facebook") return false;
    const internal = row.internal_id?.trim();
    const root = row.root_internal_id?.trim();
    if (!internal) return false;
    if (root && internal !== root) return true;
    return false;
}

/** Facebook OAuth row stuck on the user id (not a completed Page picker). */
export function isFacebookUserProfileIntegration(row: {
    provider_identifier: string;
    internal_id: string;
    root_internal_id?: string | null;
}): boolean {
    if (row.provider_identifier !== "facebook") return false;
    if (isFacebookPageChannelIntegration(row)) return false;
    const internal = row.internal_id?.trim();
    if (!internal) return false;
    const root = row.root_internal_id?.trim();
    if (root && internal === root) return true;
    return !root;
}

export function facebookPageIdFromPermalinkUrl(url: string): string | null {
    try {
        const parsed = new URL(url.includes("://") ? url : `https://${url}`);
        const fromQuery = parsed.searchParams.get("id")?.trim();
        if (fromQuery) return fromQuery;
        const pathPosts = parsed.pathname.match(/^\/(\d+)\/posts\/(\d+)/);
        if (pathPosts?.[1]) return pathPosts[1];
        return null;
    } catch {
        return null;
    }
}

async function fetchGraphCanonicalId(accessToken: string, nodeId: string): Promise<string | null> {
    const trimmed = nodeId.trim();
    if (!trimmed) return null;
    const enc = encodeURIComponent(accessToken);
    const result = await tryGraphGetJson<{ id?: string }>(
        `${GRAPH}/${encodeURIComponent(trimmed)}?fields=id&access_token=${enc}`
    );
    if (!result.ok) return null;
    return result.data.id?.trim() ?? null;
}

export type FacebookGraphPageIdCompare = "same" | "different" | "unknown";

/** Compare Page/profile ids; unknown when Graph cannot resolve both nodes (do not treat as different). */
export async function facebookGraphPageIdsCompare(
    accessToken: string,
    a: string,
    b: string
): Promise<FacebookGraphPageIdCompare> {
    const left = a.trim();
    const right = b.trim();
    if (!left || !right) return "unknown";
    if (left === right) return "same";
    const [canonicalLeft, canonicalRight] = await Promise.all([
        fetchGraphCanonicalId(accessToken, left),
        fetchGraphCanonicalId(accessToken, right),
    ]);
    if (canonicalLeft && canonicalRight) {
        return canonicalLeft === canonicalRight ? "same" : "different";
    }
    if (canonicalLeft && canonicalLeft === right) return "same";
    if (canonicalRight && canonicalRight === left) return "same";
    return "unknown";
}

export function facebookPermalinksReferToSamePost(a: string, b: string): boolean {
    const fbidA = facebookStoryFbidFromPermalinkUrl(a);
    const fbidB = facebookStoryFbidFromPermalinkUrl(b);
    if (fbidA && fbidB) {
        return fbidA === fbidB;
    }
    if (fbidA && b.toLowerCase().includes(fbidA)) {
        return true;
    }
    if (fbidB && a.toLowerCase().includes(fbidB)) {
        return true;
    }
    return a.trim() === b.trim();
}

function looksLikeHttpUrl(value: string): boolean {
    const trimmed = value.trim();
    return trimmed.startsWith("http://") || trimmed.startsWith("https://");
}

async function resolveFacebookNodeId(accessToken: string, postIdOrUrl: string): Promise<string> {
    const trimmed = postIdOrUrl.trim();
    if (!looksLikeHttpUrl(trimmed)) {
        return trimmed;
    }
    const resolved = await metaGraphIdFromPublicUrl(GRAPH, accessToken, trimmed);
    return resolved?.trim() || trimmed;
}

function graphErrorMessage(body: GraphErrorBody): string | null {
    const err = body.error;
    if (!err) return null;
    return err.message?.trim() || err.error_user_msg?.trim() || null;
}

function isFacebookStoryShape(post: FbPostRow): boolean {
    const permalink = post.permalink_url?.toLowerCase() ?? "";
    if (permalink.includes("/stories/")) return true;
    const status = (post.status_type ?? "").toLowerCase();
    return status.includes("story");
}

function attachmentCaption(post: FbPostRow): string {
    for (const attachment of post.attachments?.data ?? []) {
        const description = attachment.description?.trim();
        if (description) return description;
        const title = attachment.title?.trim();
        if (title) return title;
        for (const sub of attachment.subattachments?.data ?? []) {
            const subDescription = sub.description?.trim();
            if (subDescription) return subDescription;
            const subTitle = sub.title?.trim();
            if (subTitle) return subTitle;
        }
    }
    return "";
}

export function facebookCaptionFromPostRow(
    post: FbPostRow,
    options?: { fallbackCaption?: string | null }
): string {
    const message = post.message?.trim();
    if (message) return message;
    const story = post.story?.trim();
    if (story) return story;
    const fromAttachments = attachmentCaption(post);
    if (fromAttachments) return fromAttachments;
    const fallback = options?.fallbackCaption?.trim();
    if (fallback) return fallback;
    return "";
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
    const caption = facebookCaptionFromPostRow(post);
    return caption ? "text" : "image";
}

function rowToOwnedPost(
    post: FbPostRow,
    metricsViewCount: number | null,
    options?: { fallbackCaption?: string | null; postUrlOverride?: string | null }
): ShowcaseOwnedPost | null {
    const id = post.id?.trim();
    if (!id) return null;
    const caption = facebookCaptionFromPostRow(post, options);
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
    const postUrl =
        options?.postUrlOverride?.trim() ||
        post.permalink_url?.trim() ||
        `https://www.facebook.com/${id}`;
    return {
        externalId: id,
        postUrl,
        title: null,
        caption,
        publishedAt,
        mediaKind: facebookMediaKind(post),
        metrics,
    };
}

function photoRowToOwnedPost(
    photo: FbPhotoRow,
    metricsViewCount: number | null
): ShowcaseOwnedPost | null {
    const id = photo.id?.trim();
    if (!id) return null;
    const caption = photo.name?.trim() ?? "";
    const publishedAt = photo.created_time
        ? new Date(photo.created_time).toISOString()
        : new Date().toISOString();
    return {
        externalId: id,
        postUrl: photo.link?.trim() || `https://www.facebook.com/${id}`,
        title: null,
        caption,
        publishedAt,
        mediaKind: caption ? "image" : "image",
        metrics: facebookEngagementToShowcase({}, metricsViewCount),
    };
}

function videoRowToOwnedPost(
    video: FbVideoRow,
    metricsViewCount: number | null
): ShowcaseOwnedPost | null {
    const id = video.id?.trim();
    if (!id) return null;
    const caption = video.description?.trim() || video.title?.trim() || "";
    const publishedAt = video.created_time
        ? new Date(video.created_time).toISOString()
        : new Date().toISOString();
    return {
        externalId: id,
        postUrl: video.permalink_url?.trim() || `https://www.facebook.com/${id}`,
        title: video.title?.trim() || null,
        caption,
        publishedAt,
        mediaKind: "video",
        metrics: facebookEngagementToShowcase({}, metricsViewCount),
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

async function graphGetJson<T>(url: string): Promise<T> {
    const result = await tryGraphGetJson<T>(url);
    if (!result.ok) {
        throw new Error(result.error);
    }
    return result.data;
}

export async function tryGraphGetJson<T>(url: string): Promise<GraphGetResult<T>> {
    const res = await fetch(url);
    const json = (await res.json()) as T & GraphErrorBody;
    throwIfMetaGraphInvalidAccessToken(json);
    const message = graphErrorMessage(json);
    if (message) {
        return { ok: false, error: message, code: json.error?.code };
    }
    return { ok: true, data: json };
}

function authorMatchesPage(authorId: string | undefined, pageId: string, postGraphId?: string): boolean {
    const page = pageId.trim();
    const postId = postGraphId?.trim();
    if (postId?.includes("_")) {
        const ownerPrefix = postId.split("_")[0]?.trim();
        if (ownerPrefix && ownerPrefix === page) return true;
    }
    const author = authorId?.trim();
    if (!author) return true;
    return author === page;
}

async function finalizePostRow(
    post: FbPostRow,
    accessToken: string,
    pageId: string,
    options?: {
        fallbackCaption?: string | null;
        postUrlOverride?: string | null;
        /** Rows from `/{pageId}/published_posts` are already scoped to the connected Page. */
        fromPagePublishedFeed?: boolean;
    }
): Promise<ShowcaseOwnedPost | null> {
    if (!post.id?.trim()) return null;
    if (isFacebookStoryShape(post)) return null;
    if (
        !options?.fromPagePublishedFeed &&
        !authorMatchesPage(post.from?.id, pageId, post.id)
    ) {
        return null;
    }

    let viewCount: number | null = null;
    try {
        viewCount = await fetchPostViewCount(accessToken, post.id);
    } catch {
        viewCount = null;
    }
    return rowToOwnedPost(post, viewCount, options);
}

async function fetchOwnedPostForGraphNode(input: {
    accessToken: string;
    pageId: string;
    nodeId: string;
    permalinkUrl?: string | null;
}): Promise<ShowcaseOwnedPost | null> {
    const pageId = input.pageId.trim();
    const nodeId = input.nodeId.trim();
    if (!nodeId || looksLikeHttpUrl(nodeId)) return null;

    const permalinkUrl = input.permalinkUrl?.trim() || null;
    const fromPfbidNode = nodeId.toLowerCase().startsWith("pfbid");
    const trustPagePost = (post: FbPostRow) =>
        authorMatchesPage(post.from?.id, pageId, post.id) || Boolean(post.id?.trim().startsWith(`${pageId}_`));

    let postResult = await fetchPostRowByFields(input.accessToken, nodeId, FACEBOOK_POST_FIELDS);
    if (!postResult.ok && isFacebookGraphNonExistingFieldError(postResult.error)) {
        postResult = await fetchPostRowByFields(
            input.accessToken,
            nodeId,
            FACEBOOK_POST_FIELDS_WITHOUT_MESSAGE
        );
    }

    if (postResult.ok && postResult.data.id && (fromPfbidNode || trustPagePost(postResult.data))) {
        const owned = await finalizePostRow(postResult.data, input.accessToken, pageId, {
            postUrlOverride: permalinkUrl,
            fromPagePublishedFeed: true,
        });
        if (owned) return owned;
    }

    const enc = encodeURIComponent(input.accessToken);
    const photoResult = await tryGraphGetJson<FbPhotoRow>(
        `${GRAPH}/${encodeURIComponent(nodeId)}?fields=${FACEBOOK_PHOTO_FIELDS}&access_token=${enc}`
    );
    if (photoResult.ok && photoResult.data.id) {
        const storyId = photoResult.data.page_story_id?.trim();
        const photoCaption = photoResult.data.name?.trim() ?? "";
        if (storyId) {
            let storyPost = await fetchPostRowByFields(input.accessToken, storyId, FACEBOOK_POST_FIELDS);
            if (!storyPost.ok && isFacebookGraphNonExistingFieldError(storyPost.error)) {
                storyPost = await fetchPostRowByFields(
                    input.accessToken,
                    storyId,
                    FACEBOOK_POST_FIELDS_WITHOUT_MESSAGE
                );
            }
            if (storyPost.ok && storyPost.data.id && (fromPfbidNode || trustPagePost(storyPost.data))) {
                const owned = await finalizePostRow(storyPost.data, input.accessToken, pageId, {
                    fallbackCaption: photoCaption,
                    postUrlOverride: permalinkUrl || photoResult.data.link || null,
                    fromPagePublishedFeed: true,
                });
                if (owned) return owned;
            }
        }
        const photoFromPage =
            fromPfbidNode || authorMatchesPage(photoResult.data.from?.id, pageId, photoResult.data.page_story_id);
        if (photoFromPage) {
            const owned = photoRowToOwnedPost(photoResult.data, null);
            if (owned) {
                if (!owned.caption.trim() && photoCaption) owned.caption = photoCaption;
                if (permalinkUrl) owned.postUrl = permalinkUrl;
                if (owned.caption.trim()) return owned;
            }
        }
    }

    const videoResult = await tryGraphGetJson<FbVideoRow>(
        `${GRAPH}/${encodeURIComponent(nodeId)}?fields=${FACEBOOK_VIDEO_FIELDS}&access_token=${enc}`
    );
    if (videoResult.ok && videoResult.data.id) {
        if (fromPfbidNode || authorMatchesPage(videoResult.data.from?.id, pageId, videoResult.data.id)) {
            const owned = videoRowToOwnedPost(videoResult.data, null);
            if (owned) {
                if (permalinkUrl) owned.postUrl = permalinkUrl;
                if (owned.caption.trim()) return owned;
            }
        }
    }

    return null;
}

async function scanFacebookPagePostFeed(input: {
    accessToken: string;
    pageId: string;
    permalinkUrl: string;
    resolvedNodeId: string | null;
    edge: "published_posts" | "feed";
    maxPages?: number;
}): Promise<ShowcaseOwnedPost | null> {
    const permalink = input.permalinkUrl.trim();
    if (!permalink) return null;

    const enc = encodeURIComponent(input.accessToken);
    let fields = FACEBOOK_POST_FIELDS;
    let nextUrl: string | null =
        `${GRAPH}/${encodeURIComponent(input.pageId)}/${input.edge}?fields=${fields}&limit=50&access_token=${enc}`;
    const maxPages = Math.min(Math.max(input.maxPages ?? 12, 1), 20);
    let pages = 0;
    const pageEnc = input.pageId.trim();
    const resolvedNodeId = input.resolvedNodeId?.trim() || null;
    const pfbidNeedle = facebookPfbidNeedleFromPermalinkUrl(permalink);

    while (nextUrl && pages < maxPages) {
        let listResult: GraphGetResult<FbListJson> = await tryGraphGetJson<FbListJson>(nextUrl);
        if (!listResult.ok && isFacebookGraphNonExistingFieldError(listResult.error)) {
            fields = FACEBOOK_POST_FIELDS_WITHOUT_MESSAGE;
            if (nextUrl.includes("fields=")) {
                nextUrl = nextUrl.replace(/fields=[^&]+/, `fields=${fields}`);
            }
            listResult = await tryGraphGetJson<FbListJson>(nextUrl);
        }
        if (!listResult.ok) {
            return null;
        }
        const rows = listResult.data.data ?? [];
        for (const post of rows) {
            if (isFacebookStoryShape(post)) continue;
            const postId = post.id?.trim() ?? "";
            const permalinkMatch =
                post.permalink_url && facebookPermalinksReferToSamePost(permalink, post.permalink_url);
            const graphIdMatch =
                resolvedNodeId &&
                postId &&
                facebookGraphPostIdsReferToSamePost(postId, resolvedNodeId, pageEnc);
            const pfbidMatch =
                pfbidNeedle &&
                `${post.permalink_url ?? ""} ${postId}`.toLowerCase().includes(pfbidNeedle);
            if (!permalinkMatch && !graphIdMatch && !pfbidMatch) continue;
            const owned = await finalizePostRow(post, input.accessToken, input.pageId, {
                postUrlOverride: permalink,
                fromPagePublishedFeed: true,
            });
            if (owned) return owned;
        }
        nextUrl = listResult.data.paging?.next?.trim() || null;
        pages += 1;
    }

    return null;
}

async function findFacebookOwnedPostByPermalinkUrl(input: {
    accessToken: string;
    pageId: string;
    permalinkUrl: string;
    maxPages?: number;
}): Promise<ShowcaseOwnedPost | null> {
    const permalink = input.permalinkUrl.trim();
    if (!permalink) return null;

    const legacyPostId = facebookLegacyStoryPostIdFromPermalinkUrl(permalink);
    if (legacyPostId) {
        const legacyOwned = await fetchOwnedPostForGraphNode({
            accessToken: input.accessToken,
            pageId: input.pageId,
            nodeId: legacyPostId,
            permalinkUrl: permalink,
        });
        if (legacyOwned) return legacyOwned;
    }

    const rawStoryFbid = facebookStoryFbidRawFromPermalinkUrl(permalink);
    if (rawStoryFbid?.toLowerCase().startsWith("pfbid")) {
        const pfbidOwned = await fetchOwnedPostForGraphNode({
            accessToken: input.accessToken,
            pageId: input.pageId,
            nodeId: rawStoryFbid,
            permalinkUrl: permalink,
        });
        if (pfbidOwned) return pfbidOwned;

        const fromOg = await resolveFacebookPfbidPermalinkViaOpenGraph({
            accessToken: input.accessToken,
            pageId: input.pageId,
            permalinkUrl: permalink,
        });
        if (fromOg) return fromOg;
    }

    let resolvedNodeId: string | null = null;
    try {
        resolvedNodeId = await metaGraphIdFromPublicUrl(GRAPH, input.accessToken, permalink);
    } catch {
        resolvedNodeId = null;
    }
    const resolvedId = resolvedNodeId?.trim() || null;

    if (resolvedId && !looksLikeHttpUrl(resolvedId)) {
        const directOwned = await fetchOwnedPostForGraphNode({
            accessToken: input.accessToken,
            pageId: input.pageId,
            nodeId: resolvedId,
            permalinkUrl: permalink,
        });
        if (directOwned) return directOwned;
    }

    const scanOpts = {
        accessToken: input.accessToken,
        pageId: input.pageId,
        permalinkUrl: permalink,
        resolvedNodeId: resolvedId,
        maxPages: input.maxPages,
    };
    const fromPublished = await scanFacebookPagePostFeed({
        ...scanOpts,
        edge: "published_posts",
        maxPages: input.maxPages ?? 12,
    });
    if (fromPublished) return fromPublished;

    return scanFacebookPagePostFeed({
        ...scanOpts,
        edge: "feed",
        maxPages: input.maxPages ?? 15,
    });
}

async function fetchPostRowByFields(
    accessToken: string,
    nodeId: string,
    fields: string
): Promise<GraphGetResult<FbPostRow>> {
    const enc = encodeURIComponent(accessToken);
    return tryGraphGetJson<FbPostRow>(
        `${GRAPH}/${encodeURIComponent(nodeId)}?fields=${fields}&access_token=${enc}`
    );
}

/** Lists Page published posts (not personal profiles or stories). */
export async function listFacebookOwnedPosts(input: {
    accessToken: string;
    pageId: string;
    maxResults?: number;
}): Promise<ShowcaseOwnedPost[]> {
    const limit = Math.min(Math.max(input.maxResults ?? 50, 1), 50);
    const enc = encodeURIComponent(input.accessToken);
    const json = await graphGetJson<FbListJson>(
        `${GRAPH}/${encodeURIComponent(input.pageId)}/published_posts?fields=${FACEBOOK_POST_FIELDS}&limit=${limit}&access_token=${enc}`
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
    permalinkUrl?: string | null;
}): Promise<ShowcaseOwnedPost | null> {
    const permalinkUrl =
        input.permalinkUrl?.trim() ||
        (looksLikeHttpUrl(input.postId) ? input.postId.trim() : null) ||
        null;

    if (permalinkUrl) {
        const fromPermalink = await findFacebookOwnedPostByPermalinkUrl({
            accessToken: input.accessToken,
            pageId: input.pageId,
            permalinkUrl,
        });
        if (fromPermalink) return fromPermalink;
    }

    const nodeId = await resolveFacebookNodeId(input.accessToken, input.postId);
    if (!nodeId || looksLikeHttpUrl(nodeId)) {
        return null;
    }

    return fetchOwnedPostForGraphNode({
        accessToken: input.accessToken,
        pageId: input.pageId,
        nodeId,
        permalinkUrl,
    });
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