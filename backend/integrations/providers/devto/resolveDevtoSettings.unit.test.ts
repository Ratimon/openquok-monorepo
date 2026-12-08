import {
    devtoArticleStatusFromPublished,
    isDevtoArticlePublished,
    readDevtoPublished,
    resolveDevtoSettings,
} from "./resolveDevtoSettings.js";

describe("resolveDevtoSettings", () => {
    it("reads flat providerSettings keys (CLI/API)", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "CLI title",
                    tags: ["javascript", "webdev"],
                    canonical: "https://example.com/post",
                    organization: 42,
                    main_image: { path: "composer-media/cover.jpg" },
                    series: "Shipping notes",
                },
            })
        ).toEqual({
            title: "CLI title",
            tags: ["javascript", "webdev"],
            published: true,
            canonical: "https://example.com/post",
            organizationId: 42,
            mainImagePath: "composer-media/cover.jpg",
            series: "Shipping notes",
        });
    });

    it("reads nested devto bucket from providerSettings (web composer)", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    devto: {
                        title: "Web title",
                        tags: [{ value: 6, label: "javascript" }, { value: "ruby", label: "ruby" }],
                        canonical: "https://blog.example/canonical",
                        organization: { id: 99, name: "Acme", username: "acme" },
                        mainImage: { path: "composer-media/hero.png" },
                        series: "Web series",
                    },
                },
            })
        ).toEqual({
            title: "Web title",
            tags: ["javascript", "ruby"],
            published: true,
            canonical: "https://blog.example/canonical",
            organizationId: 99,
            mainImagePath: "composer-media/hero.png",
            series: "Web series",
        });
    });

    it("merges flat keys then applies nested devto bucket overrides", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "Flat title",
                    tags: ["one"],
                    series: "Flat series",
                    devto: {
                        title: "Nested title",
                        tags: ["two", "three"],
                        series: "Nested series",
                    },
                },
            })
        ).toMatchObject({
            title: "Nested title",
            tags: ["two", "three"],
            series: "Nested series",
        });
    });

    it("caps tags at 4 and accepts string tag names", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "Tagged",
                    tags: ["a", "b", "c", "d", "e"],
                },
            }).tags
        ).toEqual(["a", "b", "c", "d"]);
    });

    it("reads main_image as a URL string and organization as a numeric string", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "Cover",
                    main_image: "https://cdn.example.com/cover.jpg",
                    organization: "7",
                },
            })
        ).toMatchObject({
            mainImagePath: "https://cdn.example.com/cover.jpg",
            organizationId: 7,
        });
    });

    it("returns defaults when settings are empty", () => {
        expect(resolveDevtoSettings(null)).toEqual({ title: "", tags: [], published: true });
    });

    it("defaults published to true when omitted", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: { title: "Live" },
            }).published
        ).toBe(true);
    });

    it("reads article_status draft as published false", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: { title: "Drafty", article_status: "draft" },
            })
        ).toMatchObject({ published: false });
    });

    it("reads published false from boolean", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: { title: "Drafty", published: false },
            }).published
        ).toBe(false);
    });

    it("reads nested devto bucket articleStatus for draft", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "Nested draft",
                    devto: { articleStatus: "draft" },
                },
            }).published
        ).toBe(false);
    });

    it("prefers published boolean over article_status", () => {
        expect(
            readDevtoPublished({ published: false, article_status: "published" })
        ).toBe(false);
        expect(
            readDevtoPublished({ published: true, article_status: "draft" })
        ).toBe(true);
    });

    it("maps published flag to article status helpers", () => {
        expect(devtoArticleStatusFromPublished(true)).toBe("published");
        expect(devtoArticleStatusFromPublished(false)).toBe("draft");
        expect(isDevtoArticlePublished("published")).toBe(true);
        expect(isDevtoArticlePublished("draft")).toBe(false);
        expect(isDevtoArticlePublished(undefined)).toBe(true);
    });

    it("omits series when blank or whitespace-only", () => {
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "No series",
                    series: "   ",
                },
            }).series
        ).toBeUndefined();
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "No series",
                    series: "",
                },
            }).series
        ).toBeUndefined();
        expect(
            resolveDevtoSettings({
                providerSettings: {
                    title: "No series",
                    devto: { series: "  " },
                },
            }).series
        ).toBeUndefined();
    });
});
