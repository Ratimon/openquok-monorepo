import { metaGraphPublicUrlLookupCandidates } from "../meta/metaGraphPublicUrlLookup.js";
import {
    facebookCaptionFromPostRow,
    facebookGraphPostIdsReferToSamePost,
    facebookLegacyStoryPostIdFromPermalinkUrl,
    isFacebookPageChannelIntegration,
    isFacebookUserProfileIntegration,
    facebookPageIdFromPermalinkUrl,
    facebookPermalinksReferToSamePost,
    facebookGraphStorySuffixFromPostUrl,
    facebookStoryFbidRawFromPermalinkUrl,
    facebookStoryFbidFromPermalinkUrl,
    isFacebookGraphNonExistingFieldError,
} from "./launchShowcaseOwnedPosts.js";

describe("launchShowcaseOwnedPosts", () => {
    describe("metaGraphPublicUrlLookupCandidates", () => {
        it("includes minimal permalink.php candidates for pfbid URLs", () => {
            const input =
                "https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&id=61591368794883&hoisted_section_header_type=recently_published";
            const candidates = metaGraphPublicUrlLookupCandidates(input);
            expect(candidates[0]).toBe(input);
            expect(candidates).toContain(
                "https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&id=61591368794883"
            );
        });
    });
    describe("isFacebookGraphNonExistingFieldError", () => {
        it("detects Meta field mismatch errors", () => {
            expect(isFacebookGraphNonExistingFieldError("(#100) Tried accessing nonexisting field (message)")).toBe(
                true
            );
            expect(isFacebookGraphNonExistingFieldError("Something else")).toBe(false);
        });
    });

    describe("isFacebookPageChannelIntegration", () => {
        it("detects completed Page picker rows", () => {
            expect(
                isFacebookPageChannelIntegration({
                    provider_identifier: "facebook",
                    internal_id: "61591368794883",
                    root_internal_id: "user-9",
                })
            ).toBe(true);
            expect(
                isFacebookPageChannelIntegration({
                    provider_identifier: "facebook",
                    internal_id: "user-9",
                    root_internal_id: "user-9",
                })
            ).toBe(false);
        });
    });

    describe("isFacebookUserProfileIntegration", () => {
        it("detects user-only facebook rows", () => {
            expect(
                isFacebookUserProfileIntegration({
                    provider_identifier: "facebook",
                    internal_id: "user-9",
                    root_internal_id: "user-9",
                })
            ).toBe(true);
            expect(
                isFacebookUserProfileIntegration({
                    provider_identifier: "facebook",
                    internal_id: "61591368794883",
                    root_internal_id: "user-9",
                })
            ).toBe(false);
        });
    });

    describe("facebookGraphPostIdsReferToSamePost", () => {
        it("matches composite and lookup ids for the same Page post", () => {
            const page = "61591368794883";
            expect(facebookGraphPostIdsReferToSamePost(`${page}_1122`, "1122", page)).toBe(true);
            expect(facebookGraphPostIdsReferToSamePost(`${page}_1122`, `${page}_1122`, page)).toBe(true);
            expect(facebookGraphPostIdsReferToSamePost(`${page}_1122`, `${page}_9999`, page)).toBe(false);
        });
    });

    describe("facebookLegacyStoryPostIdFromPermalinkUrl", () => {
        it("builds numeric story_fbid post ids and skips pfbid", () => {
            expect(
                facebookLegacyStoryPostIdFromPermalinkUrl(
                    "https://www.facebook.com/permalink.php?story_fbid=1122&id=61591368794883"
                )
            ).toBe("61591368794883_1122");
            expect(
                facebookLegacyStoryPostIdFromPermalinkUrl(
                    "https://www.facebook.com/permalink.php?story_fbid=pfbid0abc&id=61591368794883"
                )
            ).toBeNull();
        });
    });

    describe("facebookGraphStorySuffixFromPostUrl", () => {
        it("reads trailing story id from slug and numeric post paths", () => {
            expect(
                facebookGraphStorySuffixFromPostUrl(
                    "https://www.facebook.com/122115117519378959/posts/122136610179378959"
                )
            ).toBe("122136610179378959");
            expect(
                facebookGraphStorySuffixFromPostUrl(
                    "https://www.facebook.com/61591368794883/posts/thinkrail-openquok-your-coding-agent/122136610179378959/"
                )
            ).toBe("122136610179378959");
        });
    });

    describe("facebookPageIdFromPermalinkUrl", () => {
        it("reads id from permalink.php and numeric /page/posts paths", () => {
            expect(
                facebookPageIdFromPermalinkUrl(
                    "https://www.facebook.com/permalink.php?story_fbid=pfbid0abc&id=61591368794883"
                )
            ).toBe("61591368794883");
            expect(facebookPageIdFromPermalinkUrl("https://www.facebook.com/61591368794883/posts/123")).toBe(
                "61591368794883"
            );
        });
    });

    describe("facebookPermalinksReferToSamePost", () => {
        const userUrl =
            "https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&id=61591368794883";
        const graphUrl =
            "https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&hoisted_section_header_type=recently_published";

        it("matches pfbid permalinks regardless of extra query params", () => {
            expect(facebookStoryFbidFromPermalinkUrl(userUrl)).toBe("pfbid0kfvbugrjdfj");
            expect(facebookStoryFbidRawFromPermalinkUrl(userUrl)).toBe("pfbid0kfVbUGrJDFJ");
            expect(facebookPermalinksReferToSamePost(userUrl, graphUrl)).toBe(true);
        });
    });

    describe("facebookCaptionFromPostRow", () => {
        it("prefers message then story then attachments then fallback", () => {
            expect(
                facebookCaptionFromPostRow({
                    message: "ThinkRail + OpenQuok: hello",
                    story: "ignored",
                })
            ).toBe("ThinkRail + OpenQuok: hello");

            expect(
                facebookCaptionFromPostRow(
                    {
                        story: "Story text",
                        attachments: { data: [{ description: "Attachment body" }] },
                    },
                    { fallbackCaption: "fallback" }
                )
            ).toBe("Story text");

            expect(
                facebookCaptionFromPostRow({
                    attachments: { data: [{ description: "Attachment body" }] },
                })
            ).toBe("Attachment body");

            expect(facebookCaptionFromPostRow({}, { fallbackCaption: "Photo caption" })).toBe("Photo caption");
        });
    });

});