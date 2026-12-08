import type { TwitterApi } from "twitter-api-v2";

import type {
    IntegrationRecord,
    PendingCheckResponse,
    PostDetails,
    PostResponse,
} from "../../social.integrations.interface.js";
import { extractFollowUpRepliesFromProviderSettingsObject } from "../../../utils/dtos/PostDTO.js";
import { finalizeXArticle } from "./xArticlePublish.js";
import { listUniqueArticleImageSrcs } from "./xArticleContentState.js";
import { withXErrorMapping } from "./xErrors.js";
import {
    extractXMedia,
    isXVideoMediaPath,
    readXMediaProcessingStatus,
    uploadXMediaPaths,
} from "./xMediaUpload.js";
import type { XPendingData } from "./xPendingTypes.js";
import {
    isVerifiedFromAdditionalSettings,
    parseAdditionalSettings,
} from "../../../utils/integrations/additionalSettings.js";
import {
    buildTweetPayload,
    buildTweetText,
    isXArticleSettings,
    resolveXSettings,
    validateTweetWeightedLength,
} from "./xPublish.js";
import { xReleaseUrl } from "./xCommon.js";
import { logger } from "../../../utils/Logger.js";

const BLOCKING_PUBLISH_MAX_MS = 8 * 60 * 1000;
const BLOCKING_PUBLISH_POLL_MS = 20_000;

function readProviderSettings(settings: unknown): Record<string, unknown> | null {
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return null;
    const bucket = settings as Record<string, unknown>;
    const nested = bucket.providerSettings;
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
        return nested as Record<string, unknown>;
    }
    return bucket;
}

function mediaPathsFromSettings(settings: unknown): string[] {
    return extractXMedia(settings).map((item) => item.path);
}

export async function xPostPending(
    client: TwitterApi,
    postDetails: PostDetails[],
    maxTweetLength: number
): Promise<PostResponse[]> {
    if (!postDetails.length) return [];

    const [firstPost] = postDetails;
    const resolved = resolveXSettings(firstPost.settings);
    const isArticle = isXArticleSettings(resolved);

    if (!isArticle) {
        const text = buildTweetText(firstPost.message, resolved);
        validateTweetWeightedLength(text, maxTweetLength);
    }

    const mediaPaths = mediaPathsFromSettings(firstPost.settings);
    if (isArticle && mediaPaths.some((path) => isXVideoMediaPath(path))) {
        throw new Error("X articles only support images.");
    }

    if (isArticle) {
        logger.info({
            msg: "[X] article publish: uploading media to X",
            postId: firstPost.id,
            attachmentCount: mediaPaths.length,
            hasCover: Boolean(resolved.article_cover?.path),
            coverPathPrefix: resolved.article_cover?.path?.slice(0, 80),
        });
    }

    const rootUpload = await withXErrorMapping(() =>
        uploadXMediaPaths(client, mediaPaths, isArticle)
    );
    const mediaIds = rootUpload.mediaIds;
    const processingIds = [...rootUpload.processingIds];

    const coverPath = resolved.article_cover?.path;
    let coverMediaId: string | undefined;
    if (isArticle && coverPath) {
        logger.info({ msg: "[X] article publish: uploading cover image", postId: firstPost.id });
        const coverUpload = await withXErrorMapping(() =>
            uploadXMediaPaths(client, [coverPath], true)
        );
        coverMediaId = coverUpload.mediaIds[0];
        processingIds.push(...coverUpload.processingIds);
        logger.info({
            msg: "[X] article publish: cover uploaded",
            postId: firstPost.id,
            coverMediaId,
        });
    }

    const inlineImages = isArticle ? listUniqueArticleImageSrcs(firstPost.message ?? "") : [];
    const inlineUpload = isArticle
        ? await withXErrorMapping(() => uploadXMediaPaths(client, inlineImages, true))
        : { mediaIds: [] as string[], processingIds: [] as string[] };
    processingIds.push(...inlineUpload.processingIds);

    if (isArticle) {
        logger.info({
            msg: "[X] article publish: media upload phase complete",
            postId: firstPost.id,
            inlineImageCount: inlineImages.length,
            processingMediaCount: processingIds.length,
        });
    }

    const inlineMediaIds =
        inlineImages.length > 0
            ? Object.fromEntries(inlineImages.map((src, index) => [src, inlineUpload.mediaIds[index]!]))
            : undefined;

    return [
        {
            id: firstPost.id,
            postId: "",
            releaseURL: "",
            status: "pending",
            pendingData: {
                message: isArticle ? firstPost.message ?? "" : buildTweetText(firstPost.message, resolved),
                settings: resolved,
                mediaIds,
                ...(coverMediaId ? { coverMediaId } : {}),
                ...(inlineMediaIds ? { inlineMediaIds } : {}),
                processingIds,
            } satisfies XPendingData,
        },
    ];
}

export async function xCheckPostStatus(
    client: TwitterApi,
    pendingData: XPendingData
): Promise<PendingCheckResponse> {
    if (pendingData.attempting && pendingData.confirmed) {
        throw new Error(
            "X may have already published this post; check your account before posting again to avoid duplicates."
        );
    }

    const stillProcessing: string[] = [];
    for (const mediaId of pendingData.processingIds ?? []) {
        const processing = await withXErrorMapping(() => readXMediaProcessingStatus(client, mediaId));
        if (processing?.state === "failed") {
            const detail = processing.error?.message ? `: ${processing.error.message}` : "";
            throw new Error(`X failed to process the uploaded video${detail}`);
        }
        if (processing && processing.state !== "succeeded") {
            stillProcessing.push(mediaId);
        }
    }

    if (stillProcessing.length) {
        return {
            status: "pending",
            pendingData: { ...pendingData, processingIds: stillProcessing },
        };
    }

    if (pendingData.attempting && !pendingData.confirmed) {
        return {
            status: "ready",
            pendingData: { ...pendingData, processingIds: [], confirmed: true },
        };
    }

    return {
        status: "ready",
        pendingData: { ...pendingData, processingIds: [] },
    };
}

export async function xFinalizePost(
    client: TwitterApi,
    accessToken: string,
    pendingData: XPendingData,
    integration: IntegrationRecord
): Promise<PendingCheckResponse> {
    if (!pendingData.attempting || !pendingData.confirmed) {
        const stillProcessing = (pendingData.processingIds ?? []).length > 0;
        if (stillProcessing) {
            return {
                status: "pending",
                pendingData: { ...pendingData, attempting: true, confirmed: false },
            };
        }
        pendingData = { ...pendingData, attempting: true, confirmed: true };
    }

    if (isXArticleSettings(pendingData.settings)) {
        return finalizeXArticle(client, pendingData, integration);
    }

    const settings = pendingData.settings;
    const mediaIds = (pendingData.mediaIds ?? []).filter(Boolean);
    const payload = buildTweetPayload(pendingData.message, settings, mediaIds);
    const tweet = await withXErrorMapping(() => client.v2.tweet(payload));
    const tweetId = tweet.data.id;

    return {
        status: "completed",
        postId: tweetId,
        releaseURL: xReleaseUrl(integration.name || integration.internal_id, tweetId),
    };
}

export async function runBlockingXPublish(
    client: TwitterApi,
    accessToken: string,
    postDetails: PostDetails[],
    integration: IntegrationRecord,
    maxTweetLength: number
): Promise<PostResponse[]> {
    const [response] = await xPostPending(client, postDetails, maxTweetLength);
    let pendingData = response.pendingData as XPendingData;
    const started = Date.now();

    // eslint-disable-next-line no-constant-condition
    while (true) {
        if (Date.now() - started > BLOCKING_PUBLISH_MAX_MS) {
            throw new Error("X took too long to process the media; try again.");
        }

        const check = await xCheckPostStatus(client, pendingData);
        if (check.status === "pending") {
            pendingData = check.pendingData as XPendingData;
            await new Promise((resolve) => setTimeout(resolve, BLOCKING_PUBLISH_POLL_MS));
            continue;
        }

        const result =
            check.status === "ready"
                ? await xFinalizePost(client, accessToken, check.pendingData as XPendingData, integration)
                : check;

        if (result.status === "completed") {
            return [
                {
                    id: response.id,
                    postId: result.postId,
                    releaseURL: result.releaseURL,
                    status: "success",
                },
            ];
        }

        pendingData = result.pendingData as XPendingData;
    }
}

export const X_ARTICLE_REQUIRES_PREMIUM_MESSAGE =
    "Publishing X articles requires an X Premium subscription. Enable Verified on the channel in OpenQuok after connecting an X Premium account, or switch post type to Post.";

export function assertXIntegrationVerifiedForArticle(
    additionalSettings: string | null | undefined
): string | null {
    const verified = isVerifiedFromAdditionalSettings(parseAdditionalSettings(additionalSettings));
    return verified ? null : X_ARTICLE_REQUIRES_PREMIUM_MESSAGE;
}

export function validateXCreatePost(input: {
    mediaCount: number;
    message?: string;
    rawMessage?: string;
    providerSettings?: unknown;
    settings?: unknown;
    additionalSettings?: string | null;
}): string | null {
    const settings = resolveXSettings(
        input.providerSettings ?? input.settings ?? {}
    );
    const isArticle = isXArticleSettings(settings);

    if (!isArticle && input.mediaCount > 4) {
        return "X allows up to four images or one video per post.";
    }

    if (isArticle) {
        const premiumError = assertXIntegrationVerifiedForArticle(input.additionalSettings);
        if (premiumError) return premiumError;

        if (!settings.article_title?.trim()) {
            return "X article title is required when post type is article.";
        }
        if (!settings.article_status) {
            return "X article status (draft or published) is required when post type is article.";
        }
        const paths = mediaPathsFromSettings(input.settings ?? input.providerSettings);
        if (paths.some((path) => isXVideoMediaPath(path))) {
            return "X articles only support images.";
        }
        if (settings.article_status !== "published") {
            const replies = extractFollowUpRepliesFromProviderSettingsObject(
                readProviderSettings(input.providerSettings ?? input.settings),
                "x"
            );
            if (replies.length > 0) {
                return "A draft X article cannot have thread replies; publish the article or remove follow-ups.";
            }
        }
    }

    return null;
}