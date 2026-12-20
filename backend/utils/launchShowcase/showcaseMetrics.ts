import type { AnalyticsData } from "../../integrations/social.integrations.interface";
import type { ShowcasePostMetrics } from "../../data/types/launchShowcaseTypes";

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