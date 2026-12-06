import type { TwitterApi } from "twitter-api-v2";

import type { IntegrationRecord } from "../../social.integrations.interface.js";
import { finalizeXArticle } from "./xArticlePublish.js";
import type { XPendingData } from "./xPendingTypes.js";

const integration = {
    id: "int-1",
    internal_id: "uid",
    name: "handle",
} as IntegrationRecord;

function mockClient(handlers: {
    draft?: jest.Mock;
    publish?: jest.Mock;
}): TwitterApi {
    return {
        v2: {
            post: jest.fn(async (path: string, body?: unknown) => {
                if (path === "articles/draft") {
                    return handlers.draft?.(body) ?? { data: { id: "draft-1" } };
                }
                if (path === "articles/draft-1/publish") {
                    return handlers.publish?.() ?? { data: { post_id: "post-9" } };
                }
                throw new Error(`unexpected path ${path}`);
            }),
        },
    } as unknown as TwitterApi;
}

const basePending = {
    message: "<p>Hello</p>",
    mediaIds: [],
    processingIds: [],
    coverMediaId: "cover-m",
    settings: {
        post_type: "article" as const,
        article_title: "Title",
        article_status: "published" as const,
    },
} satisfies XPendingData;

describe("finalizeXArticle", () => {
    it("returns compose edit URL for draft-only articles", async () => {
        const client = mockClient({});
        const result = await finalizeXArticle(client, {
            ...basePending,
            settings: {
                ...basePending.settings,
                article_status: "draft",
            },
        }, integration);

        expect(result.status).toBe("completed");
        expect(result.releaseURL).toBe("https://x.com/compose/articles/edit/draft-1");
        expect(result.postId).toBe("draft-1");
    });

    it("publishes and returns status URL for live articles", async () => {
        const client = mockClient({});
        const result = await finalizeXArticle(client, basePending, integration);

        expect(result.status).toBe("completed");
        expect(result.postId).toBe("post-9");
        expect(result.releaseURL).toBe("https://x.com/i/status/post-9");
    });
});