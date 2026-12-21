import { resolveFacebookPublishSettings } from "./resolveFacebookSettings.js";

describe("resolveFacebookPublishSettings", () => {
    it("defaults post type and AI flag when settings are empty", () => {
        expect(resolveFacebookPublishSettings({})).toEqual({
            postType: "post",
            isAiGenerated: false,
            url: undefined,
        });
    });

    it("reads nested facebook.isAiGenerated from providerSettings", () => {
        expect(
            resolveFacebookPublishSettings({
                providerSettings: {
                    facebook: { isAiGenerated: true, url: "https://example.com" },
                },
            })
        ).toEqual({
            postType: "post",
            isAiGenerated: true,
            url: "https://example.com",
        });
    });

    it("reads flat is_ai_generated on providerSettings", () => {
        expect(
            resolveFacebookPublishSettings({
                providerSettings: { is_ai_generated: true, post_type: "story" },
            })
        ).toEqual({
            postType: "story",
            isAiGenerated: true,
            url: undefined,
        });
    });

    it("merges nested facebook bucket over flat providerSettings keys", () => {
        expect(
            resolveFacebookPublishSettings({
                providerSettings: {
                    is_ai_generated: false,
                    facebook: { isAiGenerated: true },
                },
            })
        ).toEqual({
            postType: "post",
            isAiGenerated: true,
            url: undefined,
        });
    });
});