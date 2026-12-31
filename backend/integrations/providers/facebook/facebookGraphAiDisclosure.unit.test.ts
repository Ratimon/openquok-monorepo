import {
    applyFacebookPagePostAiDisclosure,
    normalizeFacebookPagePostId,
} from "./facebookGraphAiDisclosure.js";

describe("normalizeFacebookPagePostId", () => {
    it("keeps composite ids unchanged", () => {
        expect(normalizeFacebookPagePostId("111", "111_222", "fallback")).toBe("111_222");
    });

    it("prefixes page id when only the post segment is returned", () => {
        expect(normalizeFacebookPagePostId("111", "222", "fallback")).toBe("111_222");
    });
});

describe("applyFacebookPagePostAiDisclosure", () => {
    const originalFetch = global.fetch;

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("POSTs is_ai_generated to the Page post node", async () => {
        global.fetch = jest.fn().mockResolvedValue({
            json: async () => ({ success: true }),
        }) as typeof fetch;

        await applyFacebookPagePostAiDisclosure("111_222", "token", true);

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/111_222?access_token=token"),
            expect.objectContaining({
                method: "POST",
                body: JSON.stringify({ is_ai_generated: true }),
            })
        );
    });
});