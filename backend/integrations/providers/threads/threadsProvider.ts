import type {
    AnalyticsData,
    AuthTokenDetails,
    GenerateAuthUrlResponse,
    IntegrationRecord,
    PostDetails,
    PostResponse,
    SocialProvider,
    ValidateCreatePostInput,
} from "../../social.integrations.interface";
import type { GlobalPlugCatalogEntryDto, InternalPlugCatalogEntryDto } from "../../../utils/dtos/PlugDTO";

import dayjs from "dayjs";
import { config } from "../../../config/GlobalConfig";
import { makeId } from "../../../utils/ids/makeId";
import { publicUrlForObjectKey } from "../../../repositories/MediaRepository";
import { oauthFrontendOrigin } from "../../utils/oauthFrontendOrigin";
import { oauthFrontendSocialCallbackPath } from "../../utils/oauthFrontendCallbackPath";
import { ProviderAccessTokenExpiredError } from "../../../errors/ProviderIntegrationErrors";
import { throwIfMetaGraphInvalidAccessToken } from "../../../errors/metaGraphTokenError";
import { logger } from "../../../utils/Logger";
import { stripComposerBodyForEditor } from "../../../utils/content/stripComposerBodyForEditor.js";
import {
    appendThreadsMadeWithAiToForm,
    resolveThreadsPublishSettings,
} from "./resolveThreadsPublishSettings.js";

type ThreadsMediaItem = { path: string; bucket?: string };
type ThreadsSettingsWithMedia = { media?: { items?: ThreadsMediaItem[] } | ThreadsMediaItem[] };

const GRAPH = "https://graph.threads.net/v1.0";

/** Maps known Meta Graph body validation errors to clearer publish messages. */
export function mapThreadsGraphBodyError(message: string): string | null {
    const normalized = message.trim().toLowerCase();
    if (normalized.includes("text must be at most 500 characters")) {
        return "Threads text exceeds the 500 character limit.";
    }
    return null;
}

function mediaExtFromUrlOrKey(path: string): string {
    const raw = String(path || "").trim();
    if (!raw) return "";
    try {
        const u = new URL(raw);
        const p = u.pathname || "";
        return (p.split(".").pop() ?? "").toLowerCase();
    } catch {
        return (raw.split("?")[0]?.split("#")[0]?.split(".").pop() ?? "").toLowerCase();
    }
}

function assertThreadsSupportedMedia(pathOrUrl: string): void {
    const ext = mediaExtFromUrlOrKey(pathOrUrl);
    // Meta frequently rejects SVG for media containers; keep it explicit to avoid vague Graph errors.
    if (ext === "svg") {
        throw new Error("Threads does not support SVG uploads. Convert the image to PNG or JPEG and try again.");
    }
}



function sleepMs(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function threadsRedirectUri(): string {
    return `${oauthFrontendOrigin()}${oauthFrontendSocialCallbackPath("threads")}`;
}

function threadsOAuth(): { appId: string; appSecret: string } {
    return (config.integrations as { threads: { appId: string; appSecret: string } }).threads;
}

/** Channel-level Threads plugs (scheduled threshold checks via orchestrator). */
const THREADS_GLOBAL_PLUG_CATALOG: GlobalPlugCatalogEntryDto[] = [
    {
        methodName: "autoPlugPost",
        identifier: "threads-autoPlugPost",
        title: "Auto plug post",
        description:
            "When a thread reaches a certain number of likes, publish a reply so followers get another notification.",
        runEveryMilliseconds: 21600000,
        totalRuns: 3,
        fields: [
            {
                name: "likesAmount",
                description: "The number of likes required to trigger the reply",
                type: "number",
                placeholder: "Amount of likes",
                validation: "/^\\d+$/",
            },
            {
                name: "post",
                description: "Message content for the reply",
                type: "richtext",
                placeholder: "Post to plug",
                validation: "/^[\\s\\S]{3,}$/g",
            },
        ],
    },
];

/** Post-publish Threads plugs (same-account and cross-account internal engagement). */
const THREADS_INTERNAL_PLUG_CATALOG: InternalPlugCatalogEntryDto[] = [
    {
        identifier: "threads-internal-follow-up",
        methodName: "threadsInternalFollowUp",
        title: "Delayed follow-up reply (same account)",
        description: "Schedule an extra reply from this channel after your thread goes live.",
    },
    {
        identifier: "threads-cross-account-comment",
        methodName: "threadsCrossAccountComment",
        title: "Add comments by other accounts",
        description: "Choose other Threads channels in this workspace to comment after publish.",
        pickIntegration: ["threads"],
        fields: [
            {
                name: "comment",
                description: "The comment to add to the thread",
                type: "textarea",
                placeholder: "Enter your comment here",
            },
        ],
    },
];

/** Meta Threads OAuth provider. */
export class ThreadsProvider implements SocialProvider {
    identifier = "threads";
    name = "Threads";
    editor = "normal" as const;
    isBetweenSteps = false;
    refreshCron = true;

    scopes = [
        "threads_basic",
        "threads_content_publish",
        "threads_manage_replies",
        "threads_manage_insights",
        "threads_manage_mentions",
    ];

    globalPlugCatalog(): GlobalPlugCatalogEntryDto[] {
        return THREADS_GLOBAL_PLUG_CATALOG;
    }

    internalPlugCatalog(): InternalPlugCatalogEntryDto[] {
        return THREADS_INTERNAL_PLUG_CATALOG;
    }

    maxLength(_additionalSettings?: unknown): number {
        return 500;
    }

    validateCreatePost(input: ValidateCreatePostInput): string | null {
        if (input.status !== "scheduled") return null;
        const message = (input.message ?? "").trim();
        if (message.length > 0) return null;
        if (input.mediaCount > 0) return null;
        return "Threads requires a caption or at least one image or video.";
    }

    async post(
        userId: string,
        accessToken: string,
        postDetails: PostDetails[],
        _integration: IntegrationRecord
    ): Promise<PostResponse[]> {
        if (!postDetails.length) return [];

        const [first] = postDetails;
        const { made_with_ai: madeWithAi } = resolveThreadsPublishSettings(first.settings);
        const message = first.message ?? "";
        const media = this.extractMedia(first.settings as ThreadsSettingsWithMedia).map((m) => ({
            ...m,
            path: this.resolvePublicMediaUrl(m.path),
        }));
        if (media.length > 0) {
            logger.info({
                msg: "[Threads] publishing with media (resolved public URLs)",
                postId: first.id,
                urls: media.map((m) => m.path),
            });
            for (const m of media) {
                await this.assertUrlReachableForThreads(m.path);
            }
        }

        const creationId =
            media.length === 0
                ? await this.createTextContent(userId, accessToken, message, undefined, madeWithAi)
                : media.length === 1
                  ? await this.createSingleMediaContent(
                        userId,
                        accessToken,
                        media[0],
                        message,
                        false,
                        undefined,
                        madeWithAi
                    )
                  : await this.createCarouselContent(userId, accessToken, media, message, undefined, madeWithAi);

        const { threadId, permalink } = await this.publishThread(userId, accessToken, creationId);

        return [
            {
                id: first.id,
                postId: threadId,
                status: "success",
                releaseURL: permalink,
            },
        ];
    }

    /**
     * Create a reply (comment) under a Threads post.
     *
     * Threads uses the same two-step publish flow as posting:
     * 1) create a TEXT, IMAGE/VIDEO, or CAROUSEL media container with `reply_to_id`
     * 2) publish it via `/{threads-user-id}/threads_publish`
     */
    async comment(
        userId: string,
        postId: string,
        lastCommentId: string | undefined,
        accessToken: string,
        postDetails: PostDetails[],
        _integration: IntegrationRecord
    ): Promise<PostResponse[]> {
        if (!postDetails.length) return [];
        const [first] = postDetails;
        const { made_with_ai: madeWithAi } = resolveThreadsPublishSettings(first.settings);
        const message = stripComposerBodyForEditor("normal", first.message ?? "");
        const replyToId = (lastCommentId ?? postId ?? "").trim();

        const media = this.extractMedia(first.settings as ThreadsSettingsWithMedia).map((m) => ({
            ...m,
            path: this.resolvePublicMediaUrl(m.path),
        }));
        if (media.length > 0) {
            logger.info({
                msg: "[Threads] publishing comment with media (resolved public URLs)",
                postId: first.id,
                urls: media.map((m) => m.path),
            });
            for (const m of media) {
                await this.assertUrlReachableForThreads(m.path);
            }
        }

        if (!message.length && media.length === 0) {
            throw new Error("Threads comment message is empty");
        }
        if (!replyToId) {
            throw new Error("Threads reply_to_id is required to publish a comment");
        }

        const creationId =
            media.length === 0
                ? await this.createTextContent(userId, accessToken, message, replyToId, madeWithAi)
                : media.length === 1
                  ? await this.createSingleMediaContent(
                        userId,
                        accessToken,
                        media[0],
                        message,
                        false,
                        replyToId,
                        madeWithAi
                    )
                  : await this.createCarouselContent(userId, accessToken, media, message, replyToId, madeWithAi);

        // goes straight to publish after create; `publishThread` polls `checkLoaded` until FINISHED.
        const { threadId, permalink } = await this.publishThread(userId, accessToken, creationId);

        return [
            {
                id: first.id,
                postId: threadId,
                status: "success",
                releaseURL: permalink,
            },
        ];
    }

    /**
     * Internal plug: delayed follow-up reply from the same Threads account that published the thread.
     */
    async threadsInternalFollowUp(
        acting: IntegrationRecord,
        _original: IntegrationRecord,
        threadId: string,
        information: { message?: string; replyToParentId?: string }
    ): Promise<void> {
        const raw = typeof information?.message === "string" ? information.message : "";
        const msg = stripComposerBodyForEditor("normal", raw);
        if (!msg.length || !threadId.trim()) return;

        const parent =
            typeof information.replyToParentId === "string" && information.replyToParentId.trim().length > 0
                ? information.replyToParentId.trim()
                : undefined;

        await this.comment(
            acting.internal_id,
            threadId.trim(),
            parent,
            acting.token,
            [{ id: "threads-internal-plug", message: msg, settings: {} }],
            acting
        );
    }

    /**
     * Internal plug: comment from another Threads channel in the workspace.
     *
     * Cross-account replies require `threads_manage_mentions` so Meta allows `reply_to_id`
     * on another user's root thread.
     */
    async threadsCrossAccountComment(
        acting: IntegrationRecord,
        _original: IntegrationRecord,
        threadId: string,
        information: { comment?: string }
    ): Promise<void> {
        const raw = typeof information?.comment === "string" ? information.comment : "";
        const msg = stripComposerBodyForEditor("normal", raw);
        if (!msg.length || !threadId.trim()) return;

        await this.comment(
            acting.internal_id,
            threadId.trim(),
            undefined,
            acting.token,
            [{ id: "threads-cross-account-plug", message: msg, settings: {} }],
            acting
        );
    }

    /**
     * Global plug: when thread likes reach threshold, publish a reply (promotion / CTA).
     */
    async autoPlugPost(
        integration: IntegrationRecord,
        threadId: string,
        fields: { likesAmount: string; post: string }
    ): Promise<boolean> {
        const threshold = Number(fields.likesAmount);
        if (!Number.isFinite(threshold) || threshold < 0) return false;

        const res = await fetch(
            `${GRAPH}/${encodeURIComponent(threadId)}/insights?metric=likes&access_token=${encodeURIComponent(integration.token)}`
        );
        const body = (await res.json()) as {
            data?: Array<{
                name?: string;
                values?: Array<{ value?: number }>;
                total_value?: { value?: number };
            }>;
            error?: { message?: string };
        };

        if (!res.ok || body.error || !body.data?.length) {
            logger.warn({
                msg: "[Threads] autoPlugPost insights unavailable",
                threadId,
                err: body.error?.message,
            });
            return false;
        }

        const likesMetric = body.data.find((p) => p.name === "likes");
        const value =
            likesMetric?.values?.[0]?.value ?? likesMetric?.total_value?.value ?? 0;

        if (value < threshold) {
            return false;
        }

        await sleepMs(2000);

        const text = stripComposerBodyForEditor("normal", fields.post ?? "");
        const creationId = await this.createTextContent(integration.internal_id, integration.token, text, threadId.trim());

        await sleepMs(2000);

        await this.publishThread(integration.internal_id, integration.token, creationId);
        return true;
    }

    async refreshToken(refresh_token: string): Promise<AuthTokenDetails> {
        const { appId } = threadsOAuth();
        if (!appId) throw new Error("THREADS_APP_ID is not configured");

        const tokenRes = await fetch(
            `https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(refresh_token)}`
        );
        const { access_token } = (await tokenRes.json()) as { access_token?: string };
        if (!access_token) throw new Error("Threads token refresh failed");

        const { id, name, username, picture } = await this.fetchUserInfo(access_token);
        return {
            id,
            name,
            accessToken: access_token,
            refreshToken: access_token,
            expiresIn: dayjs().add(58, "days").unix() - dayjs().unix(),
            picture: picture || "",
            username: username || "",
        };
    }

    async generateAuthUrl(): Promise<GenerateAuthUrlResponse> {
        const { appId } = threadsOAuth();
        if (!appId) throw new Error("THREADS_APP_ID is not configured");

        const state = makeId(6);
        const codeVerifier = makeId(10);
        const redirectUri = threadsRedirectUri();
        const url =
            "https://www.threads.net/oauth/authorize" +
            `?client_id=${appId}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&state=${state}` +
            `&scope=${encodeURIComponent(this.scopes.join(","))}`;

        return { url, codeVerifier, state };
    }

    async authenticate(params: { code: string; codeVerifier: string; refresh?: string }): Promise<AuthTokenDetails | string> {
        const { appId, appSecret: secret } = threadsOAuth();
        if (!appId || !secret) return "Threads OAuth is not configured";

        const step1 = await fetch(
            "https://graph.threads.net/oauth/access_token" +
                `?client_id=${appId}` +
                `&redirect_uri=${encodeURIComponent(threadsRedirectUri())}` +
                "&grant_type=authorization_code" +
                `&client_secret=${secret}` +
                `&code=${encodeURIComponent(params.code)}`
        );
        const getAccessToken = (await step1.json()) as { access_token?: string; error?: { message?: string } };
        if (!getAccessToken.access_token) {
            return getAccessToken.error?.message ?? "Threads token exchange failed";
        }

        const step2 = await fetch(
            "https://graph.threads.net/access_token" +
                "?grant_type=th_exchange_token" +
                `&client_secret=${secret}` +
                `&access_token=${encodeURIComponent(getAccessToken.access_token)}`
        );
        const longLived = (await step2.json()) as { access_token?: string };
        if (!longLived.access_token) return "Threads long-lived token exchange failed";

        const { id, name, username, picture } = await this.fetchUserInfo(longLived.access_token);
        return {
            id,
            name,
            accessToken: longLived.access_token,
            refreshToken: longLived.access_token,
            expiresIn: dayjs().add(58, "days").unix() - dayjs().unix(),
            picture: picture || "",
            username: username || "",
        };
    }

    private extractMedia(settings: ThreadsSettingsWithMedia | undefined | null): ThreadsMediaItem[] {
        const anySettings = (settings ?? {}) as ThreadsSettingsWithMedia;
        const media = anySettings.media;

        if (Array.isArray(media)) {
            return media.filter((m): m is ThreadsMediaItem => !!m && typeof m.path === "string" && m.path.length > 0);
        }

        const items = media?.items;
        if (Array.isArray(items)) {
            return items.filter((m): m is ThreadsMediaItem => !!m && typeof m.path === "string" && m.path.length > 0);
        }

        return [];
    }

    /**
     * Composer media stores an object key (R2) in `path`. Threads needs a public HTTPS URL in `image_url` / `video_url`
     */
    private resolvePublicMediaUrl(path: string): string {
        const raw = path.trim();
        if (!raw) {
            throw new Error("Media path is empty");
        }
        assertThreadsSupportedMedia(raw);
        if (raw.startsWith("http://") || raw.startsWith("https://")) {
            return raw;
        }
        const url = publicUrlForObjectKey(raw);
        if (!url) {
            throw new Error(
                "Cannot build a public media URL for Threads (set STORAGE_R2_PUBLIC_BASE_URL for R2, or use full https:// URLs)"
            );
        }
        return url;
    }

    private async readGraphJson(res: Response): Promise<unknown> {
        const text = await res.text();
        if (!text) return {};
        try {
            return JSON.parse(text) as unknown;
        } catch {
            return { _nonJsonBody: text };
        }
    }

    private formatGraphError(prefix: string, res: Response, body: unknown): string {
        const b = body as {
            error?: { message?: string; error_subcode?: number; code?: number; error_user_msg?: string; error_user_title?: string };
            _nonJsonBody?: string;
        };
        if (b?.error?.message) {
            const mapped = mapThreadsGraphBodyError(b.error.message);
            if (mapped) {
                return `${prefix}: ${mapped}`;
            }
            const extra = [b.error.error_user_msg, b.error.error_user_title].filter(Boolean).join(" — ");
            const base = `${prefix}: ${b.error.message}${extra ? ` (${extra})` : ""}`;
            if (b.error.message === "An unknown error occurred" || b.error.message.toLowerCase().includes("unknown")) {
                return `${base} [raw: ${JSON.stringify(b).slice(0, 1200)}]`;
            }
            return base;
        }
        if (b && typeof b === "object" && "_nonJsonBody" in b && typeof b._nonJsonBody === "string") {
            return `${prefix}: HTTP ${res.status} — ${b._nonJsonBody.slice(0, 500)}`;
        }
        return `${prefix}: HTTP ${res.status} [raw: ${JSON.stringify(body).slice(0, 1200)}]`;
    }

    /** Meta fetches `image_url` from their servers; if the URL 403s or is localhost, publish fails with vague Graph errors. */
    private async assertUrlReachableForThreads(url: string): Promise<void> {
        let res = await fetch(url, { method: "HEAD", redirect: "follow" });
        if (res.status === 405 || res.status === 501) {
            res = await fetch(url, { method: "GET", headers: { Range: "bytes=0-0" }, redirect: "follow" });
        }
        if (!res.ok) {
            throw new Error(
                `Threads media URL is not publicly reachable (HTTP ${res.status}). Meta must fetch this URL; fix STORAGE_R2_PUBLIC_BASE_URL, bucket policy, or use a public https URL. url=${url}`
            );
        }
    }

    private async checkLoaded(creationId: string, accessToken: string): Promise<void> {
        for (let i = 0; i < 40; i++) {
            const res = await fetch(
                `${GRAPH}/${encodeURIComponent(creationId)}?fields=status,error_message&access_token=${encodeURIComponent(accessToken)}`
            );
            const json = (await this.readGraphJson(res)) as { status?: string; error_message?: string; error?: { message?: string } };
            if (!res.ok) {
                throw new Error(this.formatGraphError("Threads media status check failed", res, json));
            }
            const status = json.status ?? "";

            if (status === "ERROR") {
                const detail = (json.error_message as string | undefined) || "Threads media processing failed";
                const raw = JSON.stringify(json).slice(0, 2000);
                throw new Error(
                    `Threads media container ERROR: ${detail}. Full status payload: ${raw} (if this is UNKNOWN or a vague message, check image spec: JPEG/PNG, ≤8MB, public URL, sRGB)`
                );
            }
            if (status === "FINISHED") {
                await sleepMs(2000);
                return;
            }

            await sleepMs(2200);
        }

        throw new Error("Threads media processing timed out");
    }

    private async formPostThreads(userId: string, form: FormData | URLSearchParams): Promise<Response> {
        return await fetch(`${GRAPH}/${encodeURIComponent(userId)}/threads`, { method: "POST", body: form });
    }

    private async createTextContent(
        userId: string,
        accessToken: string,
        message: string,
        replyToId?: string,
        madeWithAi = false
    ): Promise<string> {
        const form = new FormData();
        form.append("media_type", "TEXT");
        form.append("text", message);
        if (replyToId && replyToId.trim().length > 0) {
            form.append("reply_to_id", replyToId.trim());
        }
        appendThreadsMadeWithAiToForm(form, { enabled: madeWithAi, isCarouselChild: false });
        form.append("access_token", accessToken);

        const res = await this.formPostThreads(userId, form);
        const json = (await this.readGraphJson(res)) as { id?: string; error?: { message?: string } };
        if (!json.id) {
            throw new Error(this.formatGraphError("Threads create text failed", res, json));
        }
        return json.id;
    }

    private async createSingleMediaContent(
        userId: string,
        accessToken: string,
        media: ThreadsMediaItem,
        message: string,
        isCarouselItem = false,
        replyToId?: string,
        madeWithAi = false
    ): Promise<string> {
        const isVideo = media.path.toLowerCase().includes(".mp4");
        // Use multipart `FormData` like `createTextContent` (proven in app); Meta also accepts x-www-form-urlencoded in curl.
        const form = new FormData();
        form.append("media_type", isVideo ? "VIDEO" : "IMAGE");
        if (isVideo) {
            form.append("video_url", media.path);
        } else {
            form.append("image_url", media.path);
        }
        if (isCarouselItem) {
            form.append("is_carousel_item", "true");
        }
        if (!isCarouselItem && replyToId && replyToId.trim().length > 0) {
            form.append("reply_to_id", replyToId.trim());
        }
        form.append("text", message);
        appendThreadsMadeWithAiToForm(form, { enabled: madeWithAi, isCarouselChild: isCarouselItem });
        form.append("access_token", accessToken);

        const res = await this.formPostThreads(userId, form);
        const json = (await this.readGraphJson(res)) as { id?: string; error?: { message?: string } };
        if (!json.id) {
            throw new Error(this.formatGraphError("Threads create media failed", res, json));
        }
        return json.id;
    }

    private async createCarouselContent(
        userId: string,
        accessToken: string,
        media: ThreadsMediaItem[],
        message: string,
        replyToId?: string,
        madeWithAi = false
    ): Promise<string> {
        const mediaIds: string[] = [];
        for (const item of media) {
            const mediaId = await this.createSingleMediaContent(
                userId,
                accessToken,
                item,
                message,
                true,
                undefined,
                madeWithAi
            );
            mediaIds.push(mediaId);
        }

        await Promise.all(mediaIds.map((id) => this.checkLoaded(id, accessToken)));

        const form = new FormData();
        form.append("text", message);
        form.append("media_type", "CAROUSEL");
        form.append("children", mediaIds.join(","));
        if (replyToId && replyToId.trim().length > 0) {
            form.append("reply_to_id", replyToId.trim());
        }
        appendThreadsMadeWithAiToForm(form, { enabled: madeWithAi, isCarouselChild: false });
        form.append("access_token", accessToken);

        const res = await this.formPostThreads(userId, form);
        const json = (await this.readGraphJson(res)) as { id?: string; error?: { message?: string } };
        if (!json.id) {
            throw new Error(this.formatGraphError("Threads create carousel failed", res, json));
        }
        return json.id;
    }

    private async publishThread(
        userId: string,
        accessToken: string,
        creationId: string
    ): Promise<{ threadId: string; permalink: string }> {
        await this.checkLoaded(creationId, accessToken);

        const pubForm = new FormData();
        pubForm.append("creation_id", creationId);
        pubForm.append("access_token", accessToken);
        const pubRes = await fetch(`${GRAPH}/${encodeURIComponent(userId)}/threads_publish`, {
            method: "POST",
            body: pubForm,
        });
        const pubJson = (await this.readGraphJson(pubRes)) as { id?: string; error?: { message?: string } };
        if (!pubJson.id) {
            throw new Error(this.formatGraphError("Threads publish failed", pubRes, pubJson));
        }

        const infoRes = await fetch(
            `${GRAPH}/${encodeURIComponent(pubJson.id)}?fields=id,permalink&access_token=${encodeURIComponent(accessToken)}`
        );
        const infoJson = (await this.readGraphJson(infoRes)) as { permalink?: string };
        if (!infoRes.ok) {
            throw new Error(this.formatGraphError("Threads fetch permalink failed", infoRes, infoJson));
        }

        return { threadId: pubJson.id, permalink: infoJson.permalink ?? "" };
    }

    private capitalizeMetric(name: string): string {
        if (!name) return name;
        return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    }

    /**
     * Account insights for the analytics dashboard (`threads_manage_insights`).
     */
    async analytics(id: string, accessToken: string, dateWindowDays: number): Promise<AnalyticsData[]> {
        const until = dayjs().endOf("day").unix();
        const since = dayjs().subtract(dateWindowDays, "day").unix();
        const url =
            `${GRAPH}/${encodeURIComponent(id)}/threads_insights` +
            `?metric=views,likes,replies,reposts,quotes&access_token=${encodeURIComponent(accessToken)}` +
            `&period=day&since=${since}&until=${until}`;

        const res = await fetch(url);
        const body = (await res.json()) as {
            data?: Array<{
                name?: string;
                total_value?: { value?: number };
                values?: Array<{ value?: number; end_time?: string }>;
            }>;
            error?: { message?: string };
        };
        if (!res.ok || body.error) {
            return [];
        }

        const today = dayjs().format("YYYY-MM-DD");
        const rows =
            body.data?.map((d) => ({
                label: this.capitalizeMetric(d.name ?? ""),
                percentageChange: 0,
                data: d.total_value
                    ? [{ total: String(d.total_value.value ?? 0), date: today }]
                    : (d.values ?? []).map((v) => ({
                          total: String(v.value ?? 0),
                          date: v.end_time ? dayjs(v.end_time).format("YYYY-MM-DD") : today,
                      })),
            })) ?? [];
        return rows.filter((r) => r.label.length > 0);
    }

    /**
     * Per-thread insights for post statistics (`threads_manage_insights`).
     */
    async postAnalytics(
        _integrationId: string,
        accessToken: string,
        threadMediaOrPostId: string,
        _fromDate: number
    ): Promise<AnalyticsData[]> {
        const today = dayjs().format("YYYY-MM-DD");
        try {
            const res = await fetch(
                `${GRAPH}/${encodeURIComponent(threadMediaOrPostId)}/insights` +
                    `?metric=views,likes,replies,reposts,quotes&access_token=${encodeURIComponent(accessToken)}`
            );
            const json = (await res.json()) as {
                data?: Array<{
                    name?: string;
                    values?: Array<{ value?: number }>;
                    total_value?: { value?: number };
                }>;
                error?: { message?: string; code?: number; error_subcode?: number };
            };
            throwIfMetaGraphInvalidAccessToken(json);
            if (!res.ok || json.error || !json.data?.length) {
                return [];
            }

            const result: AnalyticsData[] = [];
            for (const metric of json.data) {
                const value = metric.values?.[0]?.value ?? metric.total_value?.value;
                if (value === undefined) continue;

                let label = "";
                switch (metric.name) {
                    case "views":
                        label = "Views";
                        break;
                    case "likes":
                        label = "Likes";
                        break;
                    case "replies":
                        label = "Replies";
                        break;
                    case "reposts":
                        label = "Reposts";
                        break;
                    case "quotes":
                        label = "Quotes";
                        break;
                    default:
                        label = "";
                }
                if (label) {
                    result.push({
                        label,
                        percentageChange: 0,
                        data: [{ total: String(value), date: today }],
                    });
                }
            }
            return result;
        } catch (e) {
            if (e instanceof ProviderAccessTokenExpiredError) throw e;
            return [];
        }
    }

    private async fetchUserInfo(accessToken: string): Promise<{
        id: string;
        name: string;
        username: string;
        picture: string;
    }> {
        const res = await fetch(
            `https://graph.threads.net/v1.0/me?fields=id,username,threads_profile_picture_url&access_token=${encodeURIComponent(accessToken)}`
        );
        const body = (await res.json()) as {
            id?: string;
            username?: string;
            threads_profile_picture_url?: string;
        };
        const id = body.id ?? "";
        const username = body.username ?? "";
        return {
            id,
            name: username,
            picture: body.threads_profile_picture_url || "",
            username,
        };
    }
}
