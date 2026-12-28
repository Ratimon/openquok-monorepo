import {
    isSubmitGateSatisfied,
    noteCreatedAfterSubmitGateWatermark,
    noteQualifiesForSubmitGate,
    noteQualifiesForSubmitGateOnOwnEntry,
    ratingQualifiesForSubmitGate,
    resolveSubmitGateNoteWatermark,
    SUBMIT_GATE_MIN_NOTE_BODY_LENGTH,
    type LaunchShowcaseSubmitGateNotedListing,
} from "./launchShowcaseSubmitGateRules";

const TARGET_ORG = "org-submitting";
const OTHER_ORG = "org-other";
const TWENTY_CHARS = "a".repeat(SUBMIT_GATE_MIN_NOTE_BODY_LENGTH);

function approvedListing(orgId: string): LaunchShowcaseSubmitGateNotedListing {
    return { organizationId: orgId, status: "approved" };
}

describe("resolveSubmitGateNoteWatermark", () => {
    it.each([
        { input: null, expected: null },
        { input: undefined, expected: null },
        { input: "", expected: null },
        { input: "   ", expected: null },
        { input: "2026-06-01T12:00:00.000Z", expected: "2026-06-01T12:00:00.000Z" },
    ])("normalizes $input to $expected", ({ input, expected }) => {
        expect(resolveSubmitGateNoteWatermark(input)).toBe(expected);
    });
});

describe("noteQualifiesForSubmitGate", () => {
    const baseNote = { body: TWENTY_CHARS };

    it.each<{ name: string; note: { body: string }; listing: LaunchShowcaseSubmitGateNotedListing; expected: boolean }>([
        {
            name: "outside org approved listing",
            note: baseNote,
            listing: approvedListing(OTHER_ORG),
            expected: true,
        },
        {
            name: "short body",
            note: { body: "a".repeat(SUBMIT_GATE_MIN_NOTE_BODY_LENGTH - 1) },
            listing: approvedListing(OTHER_ORG),
            expected: false,
        },
        {
            name: "whitespace-only short body",
            note: { body: "   " },
            listing: approvedListing(OTHER_ORG),
            expected: false,
        },
        {
            name: "note on own workspace listing",
            note: baseNote,
            listing: approvedListing(TARGET_ORG),
            expected: false,
        },
        {
            name: "non-approved outside listing",
            note: baseNote,
            listing: { organizationId: OTHER_ORG, status: "draft" },
            expected: false,
        },
        {
            name: "queued outside listing",
            note: baseNote,
            listing: { organizationId: OTHER_ORG, status: "queued" },
            expected: false,
        },
    ])("$name → $expected", ({ note, listing, expected }) => {
        expect(noteQualifiesForSubmitGate(note, TARGET_ORG, listing)).toBe(expected);
    });

    it("accepts trimmed body at exactly the minimum length", () => {
        expect(
            noteQualifiesForSubmitGate(
                { body: `  ${"x".repeat(SUBMIT_GATE_MIN_NOTE_BODY_LENGTH)}  ` },
                TARGET_ORG,
                approvedListing(OTHER_ORG)
            )
        ).toBe(true);
    });
});

describe("noteCreatedAfterSubmitGateWatermark", () => {
    const watermark = "2026-06-15T10:00:00.000Z";

    it.each([
        { watermark: null as string | null, created: "2020-01-01T00:00:00.000Z", expected: true },
        { watermark, created: watermark, expected: false },
        { watermark, created: "2026-06-15T09:59:59.999Z", expected: false },
        { watermark, created: "2026-06-15T10:00:00.001Z", expected: true },
    ])("watermark=$watermark created=$created → $expected", ({ watermark: w, created, expected }) => {
        expect(noteCreatedAfterSubmitGateWatermark(created, w)).toBe(expected);
    });
});

describe("ratingQualifiesForSubmitGate", () => {
    it("allows ratings on another org approved listing", () => {
        expect(ratingQualifiesForSubmitGate(TARGET_ORG, approvedListing(OTHER_ORG))).toBe(true);
    });

    it("rejects ratings on own listing", () => {
        expect(ratingQualifiesForSubmitGate(TARGET_ORG, approvedListing(TARGET_ORG))).toBe(false);
    });
});

describe("isSubmitGateSatisfied", () => {
    it.each([
        { waived: true, qualifyingNoteExists: false, qualifyingRatingExists: false, expected: true },
        { waived: true, qualifyingNoteExists: true, qualifyingRatingExists: false, expected: true },
        { waived: false, qualifyingNoteExists: true, qualifyingRatingExists: false, expected: false },
        { waived: false, qualifyingNoteExists: false, qualifyingRatingExists: true, expected: false },
        { waived: false, qualifyingNoteExists: true, qualifyingRatingExists: true, expected: true },
        { waived: false, qualifyingNoteExists: false, qualifyingRatingExists: false, expected: false },
    ])(
        "waived=$waived note=$qualifyingNoteExists rating=$qualifyingRatingExists → $expected",
        (row) => {
            expect(isSubmitGateSatisfied(row)).toBe(row.expected);
        }
    );
});

describe("per-launch gate scenarios", () => {
    const watermark = "2026-06-15T10:00:00.000Z";
    const listing = approvedListing(OTHER_ORG);

    function qualifyingNoteExistsSinceLastQueue(createdAtIso: string, latestQueuedAt: string | null): boolean {
        const noteWatermark = resolveSubmitGateNoteWatermark(latestQueuedAt);
        return (
            noteQualifiesForSubmitGate({ body: TWENTY_CHARS }, TARGET_ORG, listing) &&
            noteCreatedAfterSubmitGateWatermark(createdAtIso, noteWatermark)
        );
    }

    it("first launch: note alone does not open the gate without a rating", () => {
        expect(qualifyingNoteExistsSinceLastQueue("2026-01-01T00:00:00.000Z", null)).toBe(true);
        expect(
            isSubmitGateSatisfied({
                waived: false,
                qualifyingNoteExists: qualifyingNoteExistsSinceLastQueue("2026-01-01T00:00:00.000Z", null),
                qualifyingRatingExists: false,
            })
        ).toBe(false);
        expect(
            isSubmitGateSatisfied({
                waived: false,
                qualifyingNoteExists: qualifyingNoteExistsSinceLastQueue("2026-01-01T00:00:00.000Z", null),
                qualifyingRatingExists: true,
            })
        ).toBe(true);
    });

    it("after queue: stale note before watermark does not count", () => {
        expect(qualifyingNoteExistsSinceLastQueue("2026-06-14T00:00:00.000Z", watermark)).toBe(false);
    });

    it("after queue: fresh note after watermark still needs a matching rating", () => {
        expect(qualifyingNoteExistsSinceLastQueue("2026-06-16T00:00:00.000Z", watermark)).toBe(true);
        expect(
            isSubmitGateSatisfied({
                waived: false,
                qualifyingNoteExists: qualifyingNoteExistsSinceLastQueue("2026-06-16T00:00:00.000Z", watermark),
                qualifyingRatingExists: false,
            })
        ).toBe(false);
    });

    it("waived entry satisfies gate without a qualifying note", () => {
        expect(
            isSubmitGateSatisfied({
                waived: true,
                qualifyingNoteExists: false,
            })
        ).toBe(true);
    });

    it("ignores own-org notes even when fresh", () => {
        const fresh = "2026-06-16T00:00:00.000Z";
        const noteWatermark = resolveSubmitGateNoteWatermark(watermark);
        expect(
            noteQualifiesForSubmitGate({ body: TWENTY_CHARS }, TARGET_ORG, approvedListing(TARGET_ORG)) &&
                noteCreatedAfterSubmitGateWatermark(fresh, noteWatermark)
        ).toBe(false);
    });
});

describe("noteQualifiesForSubmitGateOnOwnEntry", () => {
    const TWENTY_CHARS = "abcdefghijklmnopqrst";

    it("requires minimum body length only", () => {
        expect(noteQualifiesForSubmitGateOnOwnEntry({ body: TWENTY_CHARS })).toBe(true);
        expect(noteQualifiesForSubmitGateOnOwnEntry({ body: "short" })).toBe(false);
    });
});