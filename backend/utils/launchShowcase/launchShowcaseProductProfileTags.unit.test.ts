import {
    pricingLabelFromProfileData,
    slugifyLaunchProductTag,
    tagsFromProfileData,
} from "./launchShowcaseProductProfileTags";

describe("slugifyLaunchProductTag", () => {
    it("slugifies labels like the web helper and Postgres launch_showcase_slugify_tag", () => {
        expect(slugifyLaunchProductTag("Developer Tools")).toBe("developer-tools");
        expect(slugifyLaunchProductTag("SaaS")).toBe("saas");
        expect(slugifyLaunchProductTag("  social media  ")).toBe("social-media");
    });

    it("returns empty for blank input", () => {
        expect(slugifyLaunchProductTag("")).toBe("");
        expect(slugifyLaunchProductTag("   ")).toBe("");
    });
});

describe("tagsFromProfileData", () => {
    it("extracts non-empty string tags from profile_data.tags", () => {
        expect(tagsFromProfileData({ tags: ["SaaS", "  ", 1, "API"] })).toEqual(["SaaS", "API"]);
        expect(tagsFromProfileData({ tags: "not-array" })).toEqual([]);
        expect(tagsFromProfileData(null)).toEqual([]);
    });
});

describe("pricingLabelFromProfileData", () => {
    it("reads pricing.label when present", () => {
        expect(pricingLabelFromProfileData({ pricing: { label: "  Free tier  " } })).toBe("Free tier");
        expect(pricingLabelFromProfileData({ pricing: { label: "" } })).toBeNull();
        expect(pricingLabelFromProfileData({})).toBeNull();
    });
});