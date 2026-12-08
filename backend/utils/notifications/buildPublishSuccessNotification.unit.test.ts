import { buildPublishSuccessNotification } from "./buildPublishSuccessNotification.js";

describe("buildPublishSuccessNotification", () => {
    it("warns for Dev.to drafts instead of saying published", () => {
        const { subject, message } = buildPublishSuccessNotification({
            providerIdentifier: "devto",
            channelName: "OpenQuok",
            releaseUrl: "https://dev.to/openquok/slug",
            postDetails: {
                id: "p1",
                message: "body",
                settings: {
                    providerSettings: {
                        title: "T",
                        article_status: "draft",
                    },
                },
            },
        });
        expect(subject).toMatch(/draft is ready/i);
        expect(message).not.toMatch(/has been published/i);
        expect(message).toMatch(/Dev\.to/i);
    });

    it("warns for X article drafts", () => {
        const { subject } = buildPublishSuccessNotification({
            providerIdentifier: "x",
            channelName: "Personal",
            releaseUrl: "https://x.com/compose/articles/edit/1",
            postDetails: {
                id: "p1",
                message: "<p>Hi</p>",
                settings: {
                    providerSettings: {
                        post_type: "article",
                        article_title: "T",
                        article_status: "draft",
                    },
                },
            },
        });
        expect(subject).toMatch(/draft is ready/i);
    });

    it("uses live publish copy for normal posts", () => {
        const { subject, message } = buildPublishSuccessNotification({
            providerIdentifier: "threads",
            channelName: "openquok",
            releaseUrl: "https://threads.net/t/1",
            postDetails: { id: "p1", message: "hi", settings: {} },
        });
        expect(subject).toMatch(/has been published/i);
        expect(message).toMatch(/has been published/i);
    });
});