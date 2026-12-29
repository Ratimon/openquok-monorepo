import type { AnalyticsData } from "../../integrations/social.integrations.interface";
import type { LaunchShowcasePlatform, ShowcasePostMetrics } from "../../data/types/launchShowcaseTypes";

export type ParsedSocialPostUrl = {
    platform: LaunchShowcasePlatform;
    externalId: string;
    /** When set, resolve the Graph object id from this URL with the connected account token. */
    graphLookupUrl?: string;
};

function normalizeUrl(rawUrl: string): URL | null {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    try {
        return new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    } catch {
        return null;
    }
}

function hostOf(url: URL): string {
    return url.hostname.replace(/^www\./, "").toLowerCase();
}

function parseFacebookUrl(url: URL, raw: string): ParsedSocialPostUrl | null {
    if (url.pathname.toLowerCase().includes("/stories")) return null;

    const numericPosts = url.pathname.match(/^\/(\d+)\/posts\/(\d+)\/?$/);
    if (numericPosts?.[1] && numericPosts[2]) {
        return { platform: "facebook", externalId: `${numericPosts[1]}_${numericPosts[2]}` };
    }

    const slugTrailPosts = url.pathname.match(/^\/(\d+)\/posts\/[^/]+\/(\d+)\/?$/);
    if (slugTrailPosts?.[1] && slugTrailPosts[2]) {
        return { platform: "facebook", externalId: raw, graphLookupUrl: raw };
    }

    const looseNumericPosts = url.pathname.match(/^\/(\d+)\/posts\/(\d+)/);
    if (looseNumericPosts?.[1] && looseNumericPosts[2]) {
        return { platform: "facebook", externalId: `${looseNumericPosts[1]}_${looseNumericPosts[2]}` };
    }

    const storyFbid = url.searchParams.get("story_fbid")?.trim();
    const pageId = url.searchParams.get("id")?.trim();

    if (
        url.pathname.includes("permalink.php") ||
        (storyFbid && storyFbid.toLowerCase().startsWith("pfbid"))
    ) {
        return { platform: "facebook", externalId: raw, graphLookupUrl: raw };
    }

    if (storyFbid && pageId) {
        return { platform: "facebook", externalId: `${pageId}_${storyFbid}` };
    }

    if (
        url.pathname.includes("/posts/") ||
        url.pathname.includes("/videos/") ||
        url.pathname.includes("/reel/")
    ) {
        return { platform: "facebook", externalId: raw, graphLookupUrl: raw };
    }

    return null;
}

function parseInstagramUrl(url: URL, raw: string): ParsedSocialPostUrl | null {
    if (url.pathname.toLowerCase().includes("/stories/")) return null;
    const m = url.pathname.match(/\/(p|reel|tv)\/([^/?#]+)/i);
    if (!m?.[2]) return null;
    return { platform: "instagram", externalId: m[2], graphLookupUrl: raw };
}

function parseThreadsUrl(url: URL): ParsedSocialPostUrl | null {
    const m = url.pathname.match(/\/post\/([^/?#]+)/i);
    if (!m?.[1]) return null;
    return { platform: "threads", externalId: m[1] };
}

function parseTiktokUrl(url: URL): ParsedSocialPostUrl | null {
    const m = url.pathname.match(/\/video\/(\d+)/i);
    if (!m?.[1]) return null;
    return { platform: "tiktok", externalId: m[1] };
}

/**
 * Parses supported social post URLs into platform + external id.
 * Returns null when the host or path is not a supported listing shape (including stories).
 */
export function parseSocialPostUrl(rawUrl: string): ParsedSocialPostUrl | null {
    const url = normalizeUrl(rawUrl);
    if (!url) return null;
    const raw = url.href;
    const host = hostOf(url);

    if (host === "youtu.be") {
        const id = url.pathname.replace(/^\//, "").split("/")[0]?.trim();
        return id ? { platform: "youtube", externalId: id } : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
        const v = url.searchParams.get("v")?.trim();
        if (v) return { platform: "youtube", externalId: v };
        const shorts = url.pathname.match(/^\/shorts\/([^/?#]+)/);
        if (shorts?.[1]) return { platform: "youtube", externalId: shorts[1] };
        return null;
    }

    if (host === "x.com" || host === "twitter.com" || host === "mobile.twitter.com") {
        const m = url.pathname.match(/\/status\/(\d+)/i);
        if (m?.[1]) return { platform: "x", externalId: m[1] };
        return null;
    }

    if (host === "facebook.com" || host === "fb.com" || host === "m.facebook.com" || host === "fb.watch") {
        return parseFacebookUrl(url, raw);
    }

    if (host === "instagram.com") {
        return parseInstagramUrl(url, raw);
    }

    if (host === "threads.net") {
        return parseThreadsUrl(url);
    }

    if (host === "tiktok.com" || host === "vm.tiktok.com") {
        return parseTiktokUrl(url);
    }

    return null;
}

export function providerIdentifierToShowcasePlatform(identifier: string): LaunchShowcasePlatform | null {
    const id = identifier.trim().toLowerCase();
    if (id === "x" || id === "twitter") return "x";
    if (id === "youtube") return "youtube";
    if (id === "facebook") return "facebook";
    if (id === "instagram" || id === "instagram-business" || id === "instagram-standalone") return "instagram";
    if (id === "threads") return "threads";
    if (id === "tiktok") return "tiktok";
    return null;
}

function readMetricTotal(rows: AnalyticsData[], label: string): number | null {
    const row = rows.find((r) => r.label === label);
    const raw = row?.data?.[0]?.total;
    if (raw == null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
}

/** Maps provider post analytics rows into normalized showcase counters. */
export function showcaseMetricsFromAnalytics(rows: AnalyticsData[]): ShowcasePostMetrics {
    const likes = readMetricTotal(rows, "Likes");
    const replies = readMetricTotal(rows, "Replies");
    const comments = readMetricTotal(rows, "Comments") ?? replies;
    const reposts = readMetricTotal(rows, "Reposts") ?? 0;
    const quotes = readMetricTotal(rows, "Quotes") ?? 0;
    const views = readMetricTotal(rows, "Views") ?? readMetricTotal(rows, "Impressions");

    let shareCount: number | null = null;
    if (readMetricTotal(rows, "Reposts") != null || readMetricTotal(rows, "Quotes") != null) {
        shareCount = (reposts ?? 0) + (quotes ?? 0);
    }

    return {
        viewCount: views,
        likeCount: likes,
        commentCount: comments,
        shareCount,
    };
}

export function xPublicMetricsToShowcase(metrics: {
    impression_count?: number;
    like_count?: number;
    reply_count?: number;
    retweet_count?: number;
    quote_count?: number;
}): ShowcasePostMetrics {
    const reposts = metrics.retweet_count ?? 0;
    const quotes = metrics.quote_count ?? 0;
    return {
        viewCount: metrics.impression_count ?? null,
        likeCount: metrics.like_count ?? null,
        commentCount: metrics.reply_count ?? null,
        shareCount: reposts + quotes,
    };
}

export function facebookEngagementToShowcase(
    counts: {
        reactions?: number | null;
        comments?: number | null;
        shares?: number | null;
    },
    viewCount: number | null
): ShowcasePostMetrics {
    return {
        viewCount,
        likeCount: counts.reactions ?? null,
        commentCount: counts.comments ?? null,
        shareCount: counts.shares ?? null,
    };
}

export function youtubeStatisticsToShowcase(stats: {
    viewCount?: string | null;
    likeCount?: string | null;
    commentCount?: string | null;
}): ShowcasePostMetrics {
    const parse = (v: string | null | undefined): number | null => {
        if (v == null || v === "") return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    };
    return {
        viewCount: parse(stats.viewCount),
        likeCount: parse(stats.likeCount),
        commentCount: parse(stats.commentCount),
        shareCount: null,
    };
}