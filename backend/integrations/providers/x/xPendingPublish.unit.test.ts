import type { TwitterApi } from "twitter-api-v2";

import type { IntegrationRecord } from "../../social.integrations.interface.js";
import type { XPendingData } from "./xPendingTypes.js";
import { xCheckPostStatus, xFinalizePost, validateXCreatePost } from "./xPendingPublish.js";

const integration = {
    id: "int-1",
    organization_id: "org",
    internal_id: "123",
    name: "user",
    picture: null,
    provider_identifier: "x",
    type: "social",
    token: "tok:secret",
    refresh_token: null,
    token_expiration: null,
    root_internal_id: null,
    in_between_steps: false,
    refresh_needed: false,
    deleted_at: null,
} satisfies IntegrationRecord;

describe("validateXCreatePost", () => {
    it("requires article title and status", () => {
        expect(
            validateXCreatePost({
                mediaCount: 0,
                providerSettings: { post_type: "article" },
            })
        ).toMatch(/title/i);
        expect(
            validateXCreatePost({
                mediaCount: 0,
                providerSettings: {
                    post_type: "article",
                    article_title: "Hello",
                },
            })
        ).toBeNull();
    });

    it("rejects articles when the channel is not X Premium (Verified)", () => {
        expect(
            validateXCreatePost({
                mediaCount: 0,
                additionalSettings: JSON.stringify([{ title: "Verified", value: false }]),
                providerSettings: {
                    post_type: "article",
                    article_title: "Hello",
                    article_status: "draft",
                },
            })
        ).toMatch(/X Premium/i);
        expect(
            validateXCreatePost({
                mediaCount: 0,
                additionalSettings: JSON.stringify([{ title: "Verified", value: true }]),
                providerSettings: {
                    post_type: "article",
                    article_title: "Hello",
                    article_status: "draft",
                },
            })
        ).toBeNull();
    });

    it("rejects follow-ups on draft articles", () => {
        expect(
            validateXCreatePost({
                mediaCount: 0,
                providerSettings: {
                    post_type: "article",
                    article_title: "T",
                    article_status: "draft",
                    x: {
                        replies: [{ id: "1", message: "reply" }],
                    },
                },
            })
        ).toMatch(/draft/i);
    });
});

describe("xCheckPostStatus handshake", () => {
    const client = {
        v2: {
            get: jest.fn(),
        },
    } as unknown as TwitterApi;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("returns ready after processing completes", async () => {
        const pending: XPendingData = {
            message: "Hi",
            settings: {},
            mediaIds: [],
            processingIds: ["m1"],
        };
        (client.v2.get as jest.Mock).mockResolvedValue({
            data: { processing_info: { state: "succeeded" } },
        });

        const result = await xCheckPostStatus(client, pending);
        expect(result.status).toBe("ready");
    });

    it("witnesses an armed finalize attempt", async () => {
        const pending: XPendingData = {
            message: "Hi",
            settings: {},
            mediaIds: [],
            processingIds: [],
            attempting: true,
            confirmed: false,
        };

        const result = await xCheckPostStatus(client, pending);
        expect(result.status).toBe("ready");
        if (result.status === "ready") {
            expect((result.pendingData as XPendingData).confirmed).toBe(true);
        }
    });
});

describe("xFinalizePost", () => {
    it("publishes when media processing is already complete", async () => {
        const pending: XPendingData = {
            message: "Hi",
            settings: {},
            mediaIds: [],
            processingIds: [],
        };
        const tweet = jest.fn().mockResolvedValue({ data: { id: "tw-1" } });
        const client = { v2: { tweet } } as unknown as TwitterApi;

        const result = await xFinalizePost(client, "tok:secret", pending, integration);
        expect(result.status).toBe("completed");
        expect(tweet).toHaveBeenCalledTimes(1);
    });

    it("stays pending while video media is still processing", async () => {
        const pending: XPendingData = {
            message: "Hi",
            settings: {},
            mediaIds: [],
            processingIds: ["vid-1"],
        };
        const client = { v2: { tweet: jest.fn() } } as unknown as TwitterApi;

        const result = await xFinalizePost(client, "tok:secret", pending, integration);
        expect(result.status).toBe("pending");
        if (result.status === "pending") {
            expect((result.pendingData as XPendingData).attempting).toBe(true);
            expect((result.pendingData as XPendingData).confirmed).toBe(false);
        }
    });
});