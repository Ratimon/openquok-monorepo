/// <reference types="jest" />

import type { IntegrationRecord, PendingCheckResponse } from "backend/integrations/social.integrations.interface.js";

import {
    PENDING_PUBLISH_MAX_MS,
    PENDING_PUBLISH_POLL_MS,
    resolvePendingProviderPublish,
    type PendingPublishSocial,
} from "./resolvePendingProviderPublish.js";

const integration = { id: "int-1", token: "tok" } as IntegrationRecord;

describe("resolvePendingProviderPublish", () => {
    it("polls until checkPostStatus returns completed", async () => {
        const checkPostStatus = jest
            .fn()
            .mockResolvedValueOnce({ status: "pending", pendingData: { step: 1 } })
            .mockResolvedValueOnce({
                status: "completed",
                postId: "tw-1",
                releaseURL: "https://x.com/u/status/tw-1",
            } satisfies PendingCheckResponse);

        const social: PendingPublishSocial = {
            checkPostStatus,
            finalizePost: jest.fn(),
        };

        const sleepFn = jest.fn().mockResolvedValue(undefined);
        let t = 0;
        const results = await resolvePendingProviderPublish({
            social,
            accessToken: "tok",
            integration,
            pendingResponse: {
                id: "post-1",
                postId: "",
                releaseURL: "",
                status: "pending",
                pendingData: { step: 0 },
            },
            now: () => t,
            sleepFn,
        });

        expect(results).toEqual([
            {
                id: "post-1",
                postId: "tw-1",
                releaseURL: "https://x.com/u/status/tw-1",
                status: "success",
            },
        ]);
        expect(checkPostStatus).toHaveBeenCalledTimes(2);
        expect(sleepFn).toHaveBeenCalledWith(PENDING_PUBLISH_POLL_MS);
        expect(social.finalizePost).not.toHaveBeenCalled();
    });

    it("calls finalizePost when checkPostStatus returns ready", async () => {
        const checkPostStatus = jest.fn().mockResolvedValue({
            status: "ready",
            pendingData: { attempting: true, confirmed: true },
        });
        const finalizePost = jest.fn().mockResolvedValue({
            status: "completed",
            postId: "tw-2",
            releaseURL: "https://x.com/u/status/tw-2",
        } satisfies PendingCheckResponse);

        const results = await resolvePendingProviderPublish({
            social: { checkPostStatus, finalizePost },
            accessToken: "tok",
            integration,
            pendingResponse: {
                id: "post-2",
                postId: "",
                releaseURL: "",
                status: "pending",
                pendingData: {},
            },
            now: () => 0,
            sleepFn: jest.fn(),
        });

        expect(finalizePost).toHaveBeenCalledWith("tok", { attempting: true, confirmed: true }, integration);
        expect(results[0]?.postId).toBe("tw-2");
    });

    it("re-finalizes immediately when finalize arms with no processing media", async () => {
        const checkPostStatus = jest.fn().mockResolvedValue({
            status: "ready",
            pendingData: { processingIds: [] },
        });
        const finalizePost = jest
            .fn()
            .mockResolvedValueOnce({
                status: "pending",
                pendingData: { attempting: true, confirmed: false, processingIds: [] },
            })
            .mockResolvedValueOnce({
                status: "completed",
                postId: "tw-armed",
                releaseURL: "https://x.com/u/status/tw-armed",
            } satisfies PendingCheckResponse);

        const results = await resolvePendingProviderPublish({
            social: { checkPostStatus, finalizePost },
            accessToken: "tok",
            integration,
            pendingResponse: {
                id: "post-handshake",
                postId: "",
                releaseURL: "",
                status: "pending",
                pendingData: { processingIds: [] },
            },
            now: () => 0,
            sleepFn: jest.fn(),
        });

        expect(finalizePost).toHaveBeenCalledTimes(2);
        expect(results[0]?.postId).toBe("tw-armed");
    });

    it("throws when pendingData is missing on the initial response", async () => {
        await expect(
            resolvePendingProviderPublish({
                social: {
                    checkPostStatus: jest.fn(),
                    finalizePost: jest.fn(),
                },
                accessToken: "tok",
                integration,
                pendingResponse: {
                    id: "post-3",
                    postId: "",
                    releaseURL: "",
                    status: "pending",
                },
                now: () => 0,
                sleepFn: jest.fn(),
            })
        ).rejects.toThrow(/missing pendingData/);
    });

    it("throws after max wait elapsed", async () => {
        const checkPostStatus = jest.fn().mockResolvedValue({ status: "pending", pendingData: {} });
        let t = 0;

        await expect(
            resolvePendingProviderPublish({
                social: {
                    checkPostStatus,
                    finalizePost: jest.fn(),
                },
                accessToken: "tok",
                integration,
                pendingResponse: {
                    id: "post-4",
                    postId: "",
                    releaseURL: "",
                    status: "pending",
                    pendingData: {},
                },
                now: () => {
                    t += PENDING_PUBLISH_MAX_MS;
                    return t;
                },
                sleepFn: jest.fn().mockResolvedValue(undefined),
            })
        ).rejects.toThrow(/too long/);
    });
});