import {
    BUSINESS_PROFILE_MAX_GALLERY_URLS,
    BUSINESS_PROFILE_MAX_TAGS,
    BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH,
} from "openquok-common";
import {
    businessProfileDataSchema,
    parseBusinessProfileDataInput,
    parseBusinessProfileDataPatch,
} from "./businessProfileDataSchemas";

describe("businessProfileDataSchema", () => {
    it("accepts an empty object", () => {
        const result = businessProfileDataSchema.safeParse({});
        expect(result.success).toBe(true);
    });

    it("rejects tags above BUSINESS_PROFILE_MAX_TAGS", () => {
        const result = businessProfileDataSchema.safeParse({
            tags: Array.from({ length: BUSINESS_PROFILE_MAX_TAGS + 1 }, (_, i) => `tag-${i}`),
        });
        expect(result.success).toBe(false);
    });

    it("rejects more than three categories", () => {
        const result = businessProfileDataSchema.safeParse({
            categories: ["a", "b", "c", "d"],
        });
        expect(result.success).toBe(false);
    });

    it("rejects more than five tech stack entries", () => {
        const result = businessProfileDataSchema.safeParse({
            tech_stack: ["a", "b", "c", "d", "e", "f"],
        });
        expect(result.success).toBe(false);
    });

    it("accepts discovery list fields within limits", () => {
        const result = businessProfileDataSchema.safeParse({
            categories: ["SaaS", "AI"],
            use_cases: ["launch"],
            target_audiences: ["founders"],
            platforms: ["Web", "iOS"],
            tech_stack: ["React", "Node.js"],
            alternatives: ["https://example.com/alternative"],
        });
        expect(result.success).toBe(true);
    });

    it(`rejects more than ${BUSINESS_PROFILE_MAX_GALLERY_URLS} gallery paths`, () => {
        const result = businessProfileDataSchema.safeParse({
            gallery_urls: Array.from({ length: BUSINESS_PROFILE_MAX_GALLERY_URLS + 1 }, (_, i) => `org/p/${i}.png`),
        });
        expect(result.success).toBe(false);
    });

    it("rejects a short selling reason when acquisition is listed", () => {
        const result = businessProfileDataSchema.safeParse({
            acquisition_listed: true,
            selling_reason: "too short",
        });
        expect(result.success).toBe(false);
    });

    it("accepts acquisition listing with a long enough selling reason", () => {
        const result = businessProfileDataSchema.safeParse({
            acquisition_listed: true,
            selling_reason: "Focusing on a different product line and want a clean handoff.",
        });
        expect(result.success).toBe(true);
    });

    it("rejects unknown keys via strict mode", () => {
        const result = businessProfileDataSchema.safeParse({
            pricing_type: "free",
            internal_note: "nope",
        });
        expect(result.success).toBe(false);
    });

    it(`accepts up to ${BUSINESS_PROFILE_MAX_TAGS} tags and ${BUSINESS_PROFILE_MAX_GALLERY_URLS} gallery paths`, () => {
        const result = businessProfileDataSchema.safeParse({
            tags: Array.from({ length: BUSINESS_PROFILE_MAX_TAGS }, (_, i) => `tag-${i}`),
            gallery_urls: Array.from({ length: BUSINESS_PROFILE_MAX_GALLERY_URLS }, (_, i) => `org/p/${i}.png`),
            pricing_type: "freemium",
        });
        expect(result.success).toBe(true);
    });

    it("rejects invalid repository URLs and invalid included asset slugs", () => {
        expect(
            businessProfileDataSchema.safeParse({ repository_url: "not-a-url" }).success
        ).toBe(false);
        expect(
            businessProfileDataSchema.safeParse({ included_assets: ["domain", "not_real"] }).success
        ).toBe(false);
    });

    it("rejects a short selling reason when provided, even if acquisition is not listed", () => {
        const result = businessProfileDataSchema.safeParse({
            acquisition_listed: false,
            selling_reason: "short",
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues.some((i) => i.path[0] === "selling_reason")).toBe(true);
    });

    it(`requires selling reason length ${BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH}+ when listed`, () => {
        const result = businessProfileDataSchema.safeParse({
            acquisition_listed: true,
            selling_reason: "x".repeat(BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH - 1),
        });
        expect(result.success).toBe(false);
    });
});

describe("parseBusinessProfileDataInput", () => {
    it("normalizes empty input to an empty object", () => {
        expect(parseBusinessProfileDataInput(undefined)).toEqual({});
    });

    it("parses a full patch object", () => {
        expect(
            parseBusinessProfileDataPatch({
                social_x: "https://x.com/acme",
                included_assets: ["domain", "source_code"],
            })
        ).toEqual({
            social_x: "https://x.com/acme",
            included_assets: ["domain", "source_code"],
        });
    });

    it("accepts gallery_urls with gallery_labels and logo_label", () => {
        expect(
            parseBusinessProfileDataPatch({
                gallery_urls: ["org/profile/screenshot.png"],
                gallery_labels: ["Screenshot 1"],
                logo_label: "App icon",
            })
        ).toEqual({
            gallery_urls: ["org/profile/screenshot.png"],
            gallery_labels: ["Screenshot 1"],
            logo_label: "App icon",
        });
    });

    it("accepts chart_changelog for launch showcase product pages", () => {
        expect(parseBusinessProfileDataPatch({ chart_changelog: "## v1\n- Launched" })).toEqual({
            chart_changelog: "## v1\n- Launched",
        });
    });

    it("accepts chart_product_faq and drops blank questions", () => {
        expect(
            parseBusinessProfileDataPatch({
                chart_product_faq: [
                    { question: "What is it?", answer: "<p>Answer</p>" },
                    { question: "  ", answer: "ignored" },
                ],
            })
        ).toEqual({
            chart_product_faq: [{ question: "What is it?", answer: "<p>Answer</p>" }],
        });
    });
});
