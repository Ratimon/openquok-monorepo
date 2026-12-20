import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import {
    qualifyingNoteCutoffIso,
    shouldEntryHaveDofollow,
    top3GraceUntilIso,
    type LaunchShowcaseEntryDofollowRow,
    type LaunchShowcaseTopChartNoteContext,
} from "../utils/launchShowcase/launchShowcaseDofollowRules";

export class LaunchShowcaseDofollowService {
    constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

    async runDailyDofollowRefresh(): Promise<{ updated: number; topThree: number }> {
        const now = new Date();
        const graceUntil = top3GraceUntilIso(now);
        const noteSince = qualifyingNoteCutoffIso(now);

        const topThreeRows = await this.launchShowcaseRepository.listChartRows({
            windowDays: 7,
            tab: "top",
            platform: null,
            search: null,
            limit: 3,
            offset: 0,
        });

        for (const row of topThreeRows) {
            await this.launchShowcaseRepository.extendTop3DofollowGrace(row.entry_id, graceUntil);
        }

        const topChartNotes = await this.buildTopChartNoteContexts(topThreeRows);
        const noteAuthorIds = topChartNotes
            .map((n) => n.topNoteAuthorUserId)
            .filter((id): id is string => Boolean(id));
        const noteAuthorOrganizationIds = await this.launchShowcaseRepository.listOrganizationIdsForUsers(noteAuthorIds);

        const entries = await this.launchShowcaseRepository.listApprovedEntriesForDofollow();
        const orgOutsideNoteCache = new Map<string, boolean>();
        let updated = 0;

        for (const raw of entries) {
            const entry = raw as LaunchShowcaseEntryDofollowRow;
            let orgHasNote = orgOutsideNoteCache.get(entry.organization_id);
            if (orgHasNote === undefined) {
                orgHasNote = await this.launchShowcaseRepository.organizationHasQualifyingOutsideNoteSince(
                    entry.organization_id,
                    noteSince
                );
                orgOutsideNoteCache.set(entry.organization_id, orgHasNote);
            }

            const follow = shouldEntryHaveDofollow({
                entry,
                now,
                orgHasQualifyingOutsideNoteSince: orgHasNote,
                topChartNotes,
                noteAuthorOrganizationIds,
            });

            const override = follow ? "follow" : "nofollow";
            if (entry.dofollow_override !== override) {
                await this.launchShowcaseRepository.setDofollowOverride(entry.id, override);
                updated += 1;
            }
        }

        return { updated, topThree: topThreeRows.length };
    }

    private async buildTopChartNoteContexts(
        topRows: Array<{ post_group_id: string; entry_id: string; top_note_id: string | null }>
    ): Promise<LaunchShowcaseTopChartNoteContext[]> {
        const entryIds = [...new Set(topRows.map((r) => r.entry_id))];
        const entries = await Promise.all(entryIds.map((id) => this.launchShowcaseRepository.findEntryById(id)));
        const productProfileByEntry = new Map<string, string>();
        for (const entry of entries) {
            if (entry) productProfileByEntry.set(entry.id, entry.product_profile_id);
        }

        const noteIds = topRows.map((r) => r.top_note_id).filter((id): id is string => Boolean(id));
        const notes = await this.launchShowcaseRepository.listNotesByIds(noteIds);
        const noteById = new Map(notes.map((n) => [n.id, n]));

        return topRows.map((row) => {
            const note = row.top_note_id ? noteById.get(row.top_note_id) : undefined;
            const detail = note as { author_product_profile_id?: string | null } | undefined;
            return {
                postGroupId: row.post_group_id,
                postOwnerProductProfileId: productProfileByEntry.get(row.entry_id) ?? "",
                topNoteId: row.top_note_id,
                topNoteAuthorUserId: note?.author_user_id ?? null,
                topNoteAuthorProductProfileId: detail?.author_product_profile_id ?? null,
            };
        });
    }
}