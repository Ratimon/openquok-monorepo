import { config } from "../../../config/GlobalConfig.js";
import type { LaunchShowcasePlatform } from "../../../data/types/launchShowcaseTypes.js";
import { parseSocialPostUrl } from "../../../utils/launchShowcase/launchShowcaseIngest.js";
import { fetchWithTimeout } from "../../../utils/http/fetchWithTimeout.js";
import { redactSecretsInText } from "../../../utils/http/redactUrlSecrets.js";
import { metaFacebookGraphRoot } from "./metaGraphApi.js";

export type MetaOEmbedResult = {
    html: string;
    providerName: string;
};

export type MetaOEmbedErrorCode = "invalid_url" | "unsupported_platform" | "upstream" | "invalid_response";

export class MetaOEmbedError extends Error {
    constructor(
        message: string,
        readonly code: MetaOEmbedErrorCode
    ) {
        super(message);
        this.name = "MetaOEmbedError";
    }
}

const THREADS_OEMBED_ROOT = "https://graph.threads.com/v1.0";
const OEMBED_FETCH_TIMEOUT_MS = 25_000;
const OEMBED_CACHE_TTL_MS = 5 * 60 * 1000;

const META_OEMBED_PLATFORMS: ReadonlySet<LaunchShowcasePlatform> = new Set([
    "facebook",
    "instagram",
    "threads",
]);

type OEmbedJson = {
    html?: string;
    provider_name?: string;
    error?: { message?: string; code?: number };
};

type CacheEntry = { expiresAt: number; value: MetaOEmbedResult };
const oembedCache = new Map<string, CacheEntry>();

export function isMetaOEmbedShowcasePlatform(platform: LaunchShowcasePlatform): boolean {
    return META_OEMBED_PLATFORMS.has(platform);
}

/** Threads oEmbed accepts threads.com URLs; showcase ingest often stores threads.net permalinks. */
export function normalizeThreadsOEmbedUrl(publicUrl: string): string {
    return publicUrl.replace(/:\/\/(www\.)?threads\.net\b/i, "://www.threads.com");
}

/**
 * Reject obvious injection in upstream HTML while preserving Meta embed markup (blockquote + loader script).
 */
export function sanitizeMetaOEmbedHtml(html: string): string {
    const trimmed = html.trim();
    if (!trimmed) {
        throw new MetaOEmbedError("Embed HTML was empty", "invalid_response");
    }
    const lower = trimmed.toLowerCase();
    if (lower.includes("javascript:") || /\son[a-z]+\s*=/i.test(trimmed)) {
        throw new MetaOEmbedError("Embed HTML was rejected", "invalid_response");
    }
    return trimmed;
}

function optionalAppAccessToken(appId: string, appSecret: string): string | undefined {
    const id = appId.trim();
    const secret = appSecret.trim();
    if (!id || !secret) return undefined;
    return `${id}|${secret}`;
}

function facebookOEmbedAccessToken(): string | undefined {
    const { appId, appSecret } = (
        config.integrations as { facebook: { appId: string; appSecret: string } }
    ).facebook;
    return optionalAppAccessToken(appId, appSecret);
}

function instagramOEmbedAccessToken(): string | undefined {
    const fromFacebook = facebookOEmbedAccessToken();
    if (fromFacebook) return fromFacebook;
    const { appId, appSecret } = (
        config.integrations as { instagramStandalone: { appId: string; appSecret: string } }
    ).instagramStandalone;
    return optionalAppAccessToken(appId, appSecret);
}

function threadsOEmbedAccessToken(): string | undefined {
    const { appId, appSecret } = (
        config.integrations as { threads: { appId: string; appSecret: string } }
    ).threads;
    return optionalAppAccessToken(appId, appSecret);
}

export function buildMetaOEmbedRequestUrl(platform: LaunchShowcasePlatform, contentUrl: string): string {
    const encUrl = encodeURIComponent(contentUrl);
    if (platform === "threads") {
        const base = `${THREADS_OEMBED_ROOT}/oembed?url=${encUrl}`;
        const token = threadsOEmbedAccessToken();
        return token ? `${base}&access_token=${encodeURIComponent(token)}` : base;
    }
    const graphPath = platform === "instagram" ? "instagram_oembed" : "oembed_post";
    const base = `${metaFacebookGraphRoot()}/${graphPath}?url=${encUrl}`;
    const token =
        platform === "instagram" ? instagramOEmbedAccessToken() : facebookOEmbedAccessToken();
    return token ? `${base}&access_token=${encodeURIComponent(token)}` : base;
}

function cacheKey(platform: LaunchShowcasePlatform, contentUrl: string): string {
    return `${platform}:${contentUrl}`;
}

function readCache(key: string): MetaOEmbedResult | null {
    const row = oembedCache.get(key);
    if (!row) return null;
    if (row.expiresAt <= Date.now()) {
        oembedCache.delete(key);
        return null;
    }
    return row.value;
}

function writeCache(key: string, value: MetaOEmbedResult): void {
    oembedCache.set(key, { expiresAt: Date.now() + OEMBED_CACHE_TTL_MS, value });
}

/** Clears the in-memory oEmbed cache (unit tests). */
export function clearMetaOEmbedCacheForTests(): void {
    oembedCache.clear();
}

export async function fetchMetaOEmbed(publicUrl: string): Promise<MetaOEmbedResult> {
    const trimmed = publicUrl.trim();
    const parsed = parseSocialPostUrl(trimmed);
    if (!parsed) {
        throw new MetaOEmbedError("URL is not a supported showcase post permalink", "invalid_url");
    }
    if (!isMetaOEmbedShowcasePlatform(parsed.platform)) {
        throw new MetaOEmbedError("This platform does not use Meta oEmbed", "unsupported_platform");
    }

    const contentUrl =
        parsed.platform === "threads" ? normalizeThreadsOEmbedUrl(trimmed) : trimmed;

    const key = cacheKey(parsed.platform, contentUrl);
    const cached = readCache(key);
    if (cached) return cached;

    const requestUrl = buildMetaOEmbedRequestUrl(parsed.platform, contentUrl);
    let res: Response;
    try {
        res = await fetchWithTimeout(requestUrl, { timeoutMs: OEMBED_FETCH_TIMEOUT_MS });
    } catch (error) {
        const detail =
            error instanceof Error
                ? redactSecretsInText(error.message)
                : "Meta oEmbed request failed";
        const isTimeout = detail.includes("timed out");
        throw new MetaOEmbedError(
            isTimeout ? "Meta oEmbed timed out" : `Meta oEmbed request failed: ${detail}`,
            "upstream"
        );
    }
    let json: OEmbedJson;
    try {
        json = (await res.json()) as OEmbedJson;
    } catch {
        throw new MetaOEmbedError("Meta oEmbed returned invalid JSON", "upstream");
    }

    if (!res.ok || json.error) {
        const detail = json.error?.message?.trim() || `HTTP ${res.status}`;
        throw new MetaOEmbedError(`Meta oEmbed request failed: ${detail}`, "upstream");
    }

    const htmlRaw = json.html?.trim();
    const providerName = json.provider_name?.trim();
    if (!htmlRaw || !providerName) {
        throw new MetaOEmbedError("Meta oEmbed response was missing required fields", "invalid_response");
    }

    const result: MetaOEmbedResult = {
        html: sanitizeMetaOEmbedHtml(htmlRaw),
        providerName,
    };
    writeCache(key, result);
    return result;
}