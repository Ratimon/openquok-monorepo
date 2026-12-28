/** Minimum trimmed length for a community note to count toward the submit gate. */
export const SUBMIT_GATE_MIN_NOTE_BODY_LENGTH = 20;

export type LaunchShowcaseSubmitGateNotedListing = {
    organizationId: string;
    status: string;
};

/**
 * Watermark for “notes must be newer than last review queue” in the submitting workspace.
 * Null means the user has never queued a listing for review in that org (first submission).
 */
export function resolveSubmitGateNoteWatermark(latestQueuedAtIso: string | null | undefined): string | null {
    if (latestQueuedAtIso == null) return null;
    const trimmed = latestQueuedAtIso.trim();
    return trimmed.length === 0 ? null : trimmed;
}

/**
 * Whether a note on another org’s approved listing could satisfy the gate (ignoring timing).
 */
export function listingQualifiesForSubmitGateCommunityAction(
    targetOrganizationId: string,
    listing: LaunchShowcaseSubmitGateNotedListing
): boolean {
    if (listing.organizationId === targetOrganizationId) return false;
    if (listing.status !== "approved") return false;
    return true;
}

export function noteQualifiesForSubmitGate(
    note: { body: string },
    targetOrganizationId: string,
    notedListing: LaunchShowcaseSubmitGateNotedListing
): boolean {
    if (note.body.trim().length < SUBMIT_GATE_MIN_NOTE_BODY_LENGTH) return false;
    return listingQualifiesForSubmitGateCommunityAction(targetOrganizationId, notedListing);
}

/** Note on the listing entry being submitted (any status on that entry’s showcased post). */
export function noteQualifiesForSubmitGateOnOwnEntry(note: { body: string }): boolean {
    return note.body.trim().length >= SUBMIT_GATE_MIN_NOTE_BODY_LENGTH;
}

export function ratingQualifiesForSubmitGate(
    targetOrganizationId: string,
    ratedListing: LaunchShowcaseSubmitGateNotedListing
): boolean {
    return listingQualifiesForSubmitGateCommunityAction(targetOrganizationId, ratedListing);
}

/** Matches DB filter `created_at > watermark` when a prior queue exists. */
export function noteCreatedAfterSubmitGateWatermark(
    createdAtIso: string,
    watermarkIso: string | null
): boolean {
    if (watermarkIso === null) return true;
    return createdAtIso > watermarkIso;
}

export function isSubmitGateSatisfied(input: {
    waived: boolean;
    qualifyingNoteExists: boolean;
    qualifyingRatingExists?: boolean;
}): boolean {
    return (
        input.waived ||
        (input.qualifyingNoteExists === true && input.qualifyingRatingExists === true)
    );
}