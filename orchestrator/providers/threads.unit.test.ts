import { threadsScheduledPublishHooks } from "./threads.js";

describe("threadsScheduledPublishHooks", () => {
    it("copies made_with_ai onto follow-up comment settings when root post had AI disclosure", () => {
        const settings = threadsScheduledPublishHooks.buildFollowUpCommentSettings?.({
            rootProviderSettings: {
                threads: { madeWithAi: true },
            },
        });
        expect(settings).toEqual({ made_with_ai: true });
    });

    it("omits made_with_ai when root post did not enable disclosure", () => {
        const settings = threadsScheduledPublishHooks.buildFollowUpCommentSettings?.({
            rootProviderSettings: { threads: { madeWithAi: false } },
        });
        expect(settings).toEqual({});
    });
});