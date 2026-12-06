import type {
    IntegrationRecord,
    PendingCheckResponse,
    PostResponse,
    SocialProvider,
} from "backend/integrations/social.integrations.interface.js";

/** Align with provider blocking publish caps (e.g. X video transcoding). */
export const PENDING_PUBLISH_MAX_MS = 8 * 60 * 1000;
export const PENDING_PUBLISH_POLL_MS = 20_000;

export type PendingPublishSocial = Pick<SocialProvider, "checkPostStatus" | "finalizePost"> & {
    checkPostStatus: NonNullable<SocialProvider["checkPostStatus"]>;
    finalizePost: NonNullable<SocialProvider["finalizePost"]>;
};

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Poll `checkPostStatus` / `finalizePost` after {@link SocialProvider.postPending} returns `status: 'pending'`.
 * Mirrors in-process resolve semantics used by blocking provider `post()` wrappers.
 */
export async function resolvePendingProviderPublish(params: {
    social: PendingPublishSocial;
    accessToken: string;
    integration: IntegrationRecord;
    pendingResponse: PostResponse;
    now?: () => number;
    sleepFn?: (ms: number) => Promise<void>;
}): Promise<PostResponse[]> {
    const { social, accessToken, integration, pendingResponse } = params;
    const now = params.now ?? (() => Date.now());
    const sleepFn = params.sleepFn ?? sleep;

    let pendingData = pendingResponse.pendingData;
    if (pendingData === undefined || pendingData === null) {
        throw new Error("Pending publish response is missing pendingData");
    }

    const started = now();

    // eslint-disable-next-line no-constant-condition
    while (true) {
        if (now() - started > PENDING_PUBLISH_MAX_MS) {
            throw new Error("Publish took too long while waiting for the provider to finish processing media.");
        }

        const check = await social.checkPostStatus(accessToken, pendingData, integration);
        if (check.status === "pending") {
            pendingData = check.pendingData;
            await sleepFn(PENDING_PUBLISH_POLL_MS);
            continue;
        }

        let result: PendingCheckResponse =
            check.status === "ready"
                ? await social.finalizePost(accessToken, check.pendingData, integration)
                : check;

        if (result.status === "completed") {
            return [
                {
                    id: pendingResponse.id,
                    postId: result.postId,
                    releaseURL: result.releaseURL,
                    status: "success",
                },
            ];
        }

        const handshakePending =
            result.status === "pending" &&
            result.pendingData &&
            typeof result.pendingData === "object" &&
            !Array.isArray(result.pendingData) &&
            (result.pendingData as { attempting?: boolean; confirmed?: boolean }).attempting === true &&
            (result.pendingData as { attempting?: boolean; confirmed?: boolean }).confirmed === false;

        const processingIds =
            handshakePending && typeof result.pendingData === "object" && result.pendingData !== null
                ? (result.pendingData as { processingIds?: unknown }).processingIds
                : undefined;

        if (
            handshakePending &&
            Array.isArray(processingIds) &&
            processingIds.length === 0 &&
            typeof social.finalizePost === "function"
        ) {
            const witnessed = { ...(result.pendingData as object), confirmed: true };
            const finalizeAgain = await social.finalizePost(accessToken, witnessed, integration);
            if (finalizeAgain.status === "completed") {
                return [
                    {
                        id: pendingResponse.id,
                        postId: finalizeAgain.postId,
                        releaseURL: finalizeAgain.releaseURL,
                        status: "success",
                    },
                ];
            }
            pendingData = finalizeAgain.pendingData;
            continue;
        }

        pendingData = result.pendingData;
    }
}