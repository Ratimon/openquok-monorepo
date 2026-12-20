import {
    shouldEntryHaveDofollow,
    type LaunchShowcaseEntryDofollowRow,
} from "./launchShowcaseDofollowRules";

function entry(partial: Partial<LaunchShowcaseEntryDofollowRow>): LaunchShowcaseEntryDofollowRow {
    return {
        id: "e1",
        organization_id: "org-a",
        product_profile_id: "prof-a",
        slug: "acme",
        status: "approved",
        launch_sku: "free",
        approved_at: "2026-01-01T00:00:00.000Z",
        dofollow_override: null,
        submit_gate_waived: false,
        created_by_user_id: null,
        top3_dofollow_grace_until: null,
        ...partial,
    };
}

describe("shouldEntryHaveDofollow", () => {
    const now = new Date("2026-06-15T12:00:00.000Z");

    it("grants premium listings for life", () => {
        expect(
            shouldEntryHaveDofollow({
                entry: entry({ launch_sku: "premium" }),
                now,
                orgHasQualifyingOutsideNoteSince: false,
                topChartNotes: [],
                noteAuthorOrganizationIds: new Map(),
            })
        ).toBe(true);
    });

    it("grants standard within six months of approval", () => {
        expect(
            shouldEntryHaveDofollow({
                entry: entry({ launch_sku: "standard", approved_at: "2026-04-01T00:00:00.000Z" }),
                now,
                orgHasQualifyingOutsideNoteSince: false,
                topChartNotes: [],
                noteAuthorOrganizationIds: new Map(),
            })
        ).toBe(true);
    });

    it("requires a recent outside note for standard after six months", () => {
        expect(
            shouldEntryHaveDofollow({
                entry: entry({ launch_sku: "standard", approved_at: "2025-01-01T00:00:00.000Z" }),
                now,
                orgHasQualifyingOutsideNoteSince: false,
                topChartNotes: [],
                noteAuthorOrganizationIds: new Map(),
            })
        ).toBe(false);
        expect(
            shouldEntryHaveDofollow({
                entry: entry({ launch_sku: "standard", approved_at: "2025-01-01T00:00:00.000Z" }),
                now,
                orgHasQualifyingOutsideNoteSince: true,
                topChartNotes: [],
                noteAuthorOrganizationIds: new Map(),
            })
        ).toBe(true);
    });

    it("honors top-three grace for free listings", () => {
        expect(
            shouldEntryHaveDofollow({
                entry: entry({ top3_dofollow_grace_until: "2026-06-20T00:00:00.000Z" }),
                now,
                orgHasQualifyingOutsideNoteSince: false,
                topChartNotes: [],
                noteAuthorOrganizationIds: new Map(),
            })
        ).toBe(true);
    });
});