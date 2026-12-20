import type { LaunchShowcaseEntryRow, LaunchShowcaseSku } from "../../data/types/launchShowcaseTypes";

export type LaunchShowcaseEntryDofollowRow = LaunchShowcaseEntryRow & {
    top3_dofollow_grace_until: string | null;
};

export type LaunchShowcaseTopChartNoteContext = {
    postGroupId: string;
    postOwnerProductProfileId: string;
    topNoteId: string | null;
    topNoteAuthorUserId: string | null;
    topNoteAuthorProductProfileId: string | null;
};

const SIX_MONTHS_MS = 183 * 24 * 60 * 60 * 1000;
const NOTE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function shouldEntryHaveDofollow(input: {
    entry: LaunchShowcaseEntryDofollowRow;
    now: Date;
    orgHasQualifyingOutsideNoteSince: boolean;
    topChartNotes: LaunchShowcaseTopChartNoteContext[];
    noteAuthorOrganizationIds: Map<string, Set<string>>;
}): boolean {
    const { entry, now, orgHasQualifyingOutsideNoteSince, topChartNotes, noteAuthorOrganizationIds } = input;
    if (entry.status !== "approved") return false;

    const sku: LaunchShowcaseSku = entry.launch_sku;
    if (sku === "premium") return true;

    if (sku === "standard") {
        if (entry.approved_at) {
            const approvedAt = new Date(entry.approved_at).getTime();
            if (!Number.isNaN(approvedAt) && now.getTime() - approvedAt < SIX_MONTHS_MS) {
                return true;
            }
        }
        return orgHasQualifyingOutsideNoteSince;
    }

    if (entry.top3_dofollow_grace_until) {
        const graceUntil = new Date(entry.top3_dofollow_grace_until).getTime();
        if (!Number.isNaN(graceUntil) && graceUntil > now.getTime()) {
            return true;
        }
    }

    if (!orgHasQualifyingOutsideNoteSince) return false;

    for (const row of topChartNotes) {
        if (!row.topNoteId || !row.topNoteAuthorUserId) continue;
        if (
            row.topNoteAuthorProductProfileId &&
            row.topNoteAuthorProductProfileId === row.postOwnerProductProfileId
        ) {
            continue;
        }
        const authorOrgs = noteAuthorOrganizationIds.get(row.topNoteAuthorUserId);
        if (authorOrgs?.has(entry.organization_id)) {
            return true;
        }
    }

    return false;
}

export function qualifyingNoteCutoffIso(now: Date): string {
    return new Date(now.getTime() - NOTE_WINDOW_MS).toISOString();
}

export function top3GraceUntilIso(now: Date): string {
    return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
}