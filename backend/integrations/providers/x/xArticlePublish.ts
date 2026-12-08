import type { TwitterApi } from "twitter-api-v2";

import type { IntegrationRecord, PendingCheckResponse } from "../../social.integrations.interface.js";
import { logger } from "../../../utils/Logger.js";
import { xArticleDraftEditUrl, xReleaseUrl } from "./xCommon.js";
import { withXErrorMapping } from "./xErrors.js";
import { normalizeComposerHtmlForXArticle } from "../../../utils/content/composerHtmlNormalize.js";
import { articleContentState } from "./xArticleContentState.js";
import type { XPendingData } from "./xPendingTypes.js";
import type { XArticleStatus } from "./xPublish.js";

function isArticlePublished(status: XArticleStatus | undefined): boolean {
    return status === "published";
}

export async function finalizeXArticle(
    client: TwitterApi,
    pendingData: XPendingData,
    integration: IntegrationRecord
): Promise<PendingCheckResponse> {
    const settings = pendingData.settings;
    const embeddedMediaIds = (pendingData.mediaIds ?? []).filter(Boolean);
    const publishLive = isArticlePublished(settings.article_status);

    logger.info({
        msg: "[X] article publish: creating draft",
        articleStatus: settings.article_status,
        publishLive,
        hasCoverMediaId: Boolean(pendingData.coverMediaId),
        embeddedMediaCount: embeddedMediaIds.length,
        inlineImageCount: Object.keys(pendingData.inlineMediaIds ?? {}).length,
    });

    const draftBody = {
        title: settings.article_title,
        content_state: articleContentState(
            normalizeComposerHtmlForXArticle(pendingData.message ?? ""),
            embeddedMediaIds,
            pendingData.inlineMediaIds ?? {}
        ),
        ...(pendingData.coverMediaId
            ? {
                  cover_media: {
                      media_category: "tweet_image",
                      media_id: pendingData.coverMediaId,
                  },
              }
            : {}),
    };

    const draftResponse = await withXErrorMapping(() =>
        client.v2.post<{ data: { id: string; title?: string } }>("articles/draft", draftBody)
    );

    const draftId = draftResponse.data?.id;
    if (!draftId) {
        throw new Error("X could not create the article draft.");
    }

    logger.info({ msg: "[X] article publish: draft created", draftId });

    if (!publishLive) {
        return {
            status: "completed",
            postId: draftId,
            releaseURL: xArticleDraftEditUrl(draftId),
        };
    }

    logger.info({ msg: "[X] article publish: publishing draft", draftId });

    const publishResponse = await withXErrorMapping(() =>
        client.v2.post<{ data: { post_id?: string } }>(`articles/${draftId}/publish`, {})
    );

    const postId = publishResponse.data?.post_id;
    if (!postId) {
        throw new Error(
            `X created the article draft (${xArticleDraftEditUrl(draftId)}) but could not publish it; open the draft on X or try again.`
        );
    }

    return {
        status: "completed",
        postId,
        releaseURL: xReleaseUrl(integration.name || integration.internal_id, postId),
    };
}