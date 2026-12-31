import {
    appendThreadsMadeWithAiToForm,
    resolveThreadsPublishSettings,
    shouldAppendThreadsMadeWithAi,
} from "./resolveThreadsPublishSettings.js";

function formEntry(form: FormData, key: string): string | undefined {
    for (const [k, v] of form.entries()) {
        if (k === key) return typeof v === "string" ? v : undefined;
    }
    return undefined;
}

describe("resolveThreadsPublishSettings", () => {
    it("reads flat made_with_ai from providerSettings", () => {
        expect(
            resolveThreadsPublishSettings({
                providerSettings: { made_with_ai: true },
            }).made_with_ai
        ).toBe(true);
    });

    it("reads nested threads.madeWithAi", () => {
        expect(
            resolveThreadsPublishSettings({
                providerSettings: {
                    made_with_ai: false,
                    threads: { madeWithAi: true },
                },
            }).made_with_ai
        ).toBe(true);
    });

    it("prefers nested threads bucket over flat providerSettings keys", () => {
        expect(
            resolveThreadsPublishSettings({
                providerSettings: {
                    made_with_ai: true,
                    threads: { madeWithAi: false },
                },
            }).made_with_ai
        ).toBe(false);
    });

    it("reads legacy flat settings.threads bucket", () => {
        expect(
            resolveThreadsPublishSettings({
                threads: { madeWithAi: true },
            }).made_with_ai
        ).toBe(true);
    });

    it("falls back to defaults when settings are empty", () => {
        expect(resolveThreadsPublishSettings(null)).toEqual({ made_with_ai: false });
    });
});

describe("shouldAppendThreadsMadeWithAi", () => {
    it("appends for text and single media when enabled", () => {
        expect(shouldAppendThreadsMadeWithAi({ enabled: true, isCarouselChild: false })).toBe(true);
    });

    it("omits when disabled", () => {
        expect(shouldAppendThreadsMadeWithAi({ enabled: false, isCarouselChild: false })).toBe(false);
    });

    it("omits on carousel children", () => {
        expect(shouldAppendThreadsMadeWithAi({ enabled: true, isCarouselChild: true })).toBe(false);
    });
});

describe("appendThreadsMadeWithAiToForm", () => {
    it("sets is_made_with_ai on parent containers only", () => {
        const parent = new FormData();
        appendThreadsMadeWithAiToForm(parent, { enabled: true, isCarouselChild: false });
        expect(formEntry(parent, "is_made_with_ai")).toBe("true");

        const child = new FormData();
        appendThreadsMadeWithAiToForm(child, { enabled: true, isCarouselChild: true });
        expect(formEntry(child, "is_made_with_ai")).toBeUndefined();
    });
});