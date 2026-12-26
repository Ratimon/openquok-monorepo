import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type {
    LaunchShowcaseNoteDetailRow,
    LaunchShowcaseNoteRating,
    LaunchShowcasePublicUserBriefRow,
} from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import type { LaunchShowcaseCommunityNotePromptKey } from "../utils/launchShowcase/launchShowcaseCommunityNotePrompts";
import { resolveCommunityNotePrompt } from "../utils/launchShowcase/launchShowcaseCommunityNotePrompts";

export type LaunchShowcaseCommunityNoteAuthorDto = {
    userId: string;
    username: string | null;
    fullName: string | null;
    avatarUrl: string | null;
};

export type LaunchShowcaseNotePublicDto = {
    id: string;
    promptKey: LaunchShowcaseCommunityNotePromptKey;
    questionText: string;
    body: string;
    authorUserId: string;
    author: LaunchShowcaseCommunityNoteAuthorDto;
    authorProductProfileId: string | null;
    createdAt: string;
    score: number;
    ratingCount: number;
    viewerRating: LaunchShowcaseNoteRating | null;
};

function authorFromUserBrief(
    user: LaunchShowcasePublicUserBriefRow | undefined,
    userId: string
): LaunchShowcaseCommunityNoteAuthorDto {
    return {
        userId,
        username: user?.username ?? null,
        fullName: user?.full_name ?? null,
        avatarUrl: user?.avatar_url ?? null,
    };
}

function ratingToScore(rating: LaunchShowcaseNoteRating): number {
    if (rating === "helpful") return 1;
    if (rating === "not_helpful") return -1;
    return 0;
}

export class LaunchShowcaseCommunityService {
    constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

    async followEntry(params: { userId: string; entryId: string }): Promise<void> {
        const entry = await this.launchShowcaseRepository.findEntryById(params.entryId);
        if (!entry || entry.status !== "approved") {
            throw new AppError("Listing not found", 404);
        }
        if (await this.userBelongsToOrganization(params.userId, entry.organization_id)) {
            throw new AppError("You cannot follow your own listing", 400);
        }
        await this.launchShowcaseRepository.insertFollow(params.userId, params.entryId);
    }

    async unfollowEntry(params: { userId: string; entryId: string }): Promise<void> {
        const entry = await this.launchShowcaseRepository.findEntryById(params.entryId);
        if (
            entry &&
            (await this.userBelongsToOrganization(params.userId, entry.organization_id))
        ) {
            throw new AppError("You cannot unfollow your own listing", 400);
        }
        await this.launchShowcaseRepository.deleteFollow(params.userId, params.entryId);
    }

    async createNote(params: {
        userId: string;
        postGroupId: string;
        promptKey: string;
        questionText?: string | null;
        body: string;
        authorProductProfileId?: string | null;
    }): Promise<LaunchShowcaseNotePublicDto> {
        const body = params.body.trim();
        if (body.length < 20) {
            throw new AppError("Community note answers must be at least 20 characters", 400);
        }

        const prompt = resolveCommunityNotePrompt({
            promptKey: params.promptKey,
            questionText: params.questionText,
        });

        const group = await this.launchShowcaseRepository.getPostGroupCommunityContext(params.postGroupId);
        if (!group || group.entryStatus !== "approved") {
            throw new AppError("Post not found", 404);
        }

        let authorProductProfileId = params.authorProductProfileId ?? null;
        if (authorProductProfileId) {
            if (authorProductProfileId === group.entryProductProfileId) {
                throw new AppError("Notes written as the listed business cannot earn community credit", 400);
            }
        }

        const note = await this.launchShowcaseRepository.insertNote({
            postGroupId: params.postGroupId,
            authorUserId: params.userId,
            authorProductProfileId,
            promptKey: prompt.promptKey,
            questionText: prompt.questionText,
            body,
        });

        const [authorBrief] = await this.launchShowcaseRepository.listPublicUserBriefs([params.userId]);

        return {
            id: note.id,
            promptKey: prompt.promptKey,
            questionText: prompt.questionText,
            body: note.body,
            authorUserId: note.author_user_id,
            author: authorFromUserBrief(authorBrief, note.author_user_id),
            authorProductProfileId: note.author_product_profile_id,
            createdAt: note.created_at,
            score: 0,
            ratingCount: 0,
            viewerRating: null,
        };
    }

    async listNotesForPostGroup(params: {
        postGroupId: string;
        viewerUserId: string | null;
    }): Promise<LaunchShowcaseNotePublicDto[]> {
        const group = await this.launchShowcaseRepository.getPostGroupCommunityContext(params.postGroupId);
        if (!group || group.entryStatus !== "approved") {
            throw new AppError("Post not found", 404);
        }

        const notes = await this.launchShowcaseRepository.listNotesForPostGroup(params.postGroupId);
        return this.toPublicNoteDtos(notes, params.viewerUserId);
    }

    /** Aggregate public notes for many post groups (newest first within each group). */
    async listNotesForPostGroups(params: {
        postGroupIds: string[];
        viewerUserId: string | null;
    }): Promise<Map<string, LaunchShowcaseNotePublicDto[]>> {
        const uniqueIds = [...new Set(params.postGroupIds.filter((id) => id.trim().length > 0))];
        const out = new Map<string, LaunchShowcaseNotePublicDto[]>();
        for (const id of uniqueIds) {
            out.set(id, []);
        }
        if (uniqueIds.length === 0) return out;

        const notes = await this.launchShowcaseRepository.listNotesForPostGroups(uniqueIds);
        if (notes.length === 0) return out;

        const dtos = await this.toPublicNoteDtos(notes, params.viewerUserId);
        for (let i = 0; i < notes.length; i++) {
            const groupId = notes[i].post_group_id;
            const list = out.get(groupId) ?? [];
            list.push(dtos[i]);
            out.set(groupId, list);
        }
        return out;
    }

    private async toPublicNoteDtos(
        notes: LaunchShowcaseNoteDetailRow[],
        viewerUserId: string | null
    ): Promise<LaunchShowcaseNotePublicDto[]> {
        const ratings = await this.launchShowcaseRepository.listRatingsForNotes(notes.map((n) => n.id));

        const scoreByNote = new Map<string, { score: number; ratingCount: number }>();
        const viewerRatingByNote = new Map<string, LaunchShowcaseNoteRating>();
        for (const note of notes) {
            scoreByNote.set(note.id, { score: 0, ratingCount: 0 });
        }
        for (const row of ratings) {
            const agg = scoreByNote.get(row.note_id) ?? { score: 0, ratingCount: 0 };
            agg.score += ratingToScore(row.rating);
            agg.ratingCount += 1;
            scoreByNote.set(row.note_id, agg);
            if (viewerUserId && row.rater_user_id === viewerUserId) {
                viewerRatingByNote.set(row.note_id, row.rating);
            }
        }

        const authorIds = [...new Set(notes.map((note) => note.author_user_id))];
        const authorBriefs = await this.launchShowcaseRepository.listPublicUserBriefs(authorIds);
        const authorById = new Map(authorBriefs.map((user) => [user.id, user]));

        return notes.map((note) => {
            const agg = scoreByNote.get(note.id) ?? { score: 0, ratingCount: 0 };
            return {
                id: note.id,
                promptKey: note.prompt_key as LaunchShowcaseCommunityNotePromptKey,
                questionText: note.question_text,
                body: note.body,
                authorUserId: note.author_user_id,
                author: authorFromUserBrief(authorById.get(note.author_user_id), note.author_user_id),
                authorProductProfileId: note.author_product_profile_id,
                createdAt: note.created_at,
                score: agg.score,
                ratingCount: agg.ratingCount,
                viewerRating: viewerRatingByNote.get(note.id) ?? null,
            };
        });
    }

    async rateNote(params: {
        userId: string;
        noteId: string;
        rating: LaunchShowcaseNoteRating;
    }): Promise<void> {
        const context = await this.launchShowcaseRepository.getNoteCommunityContext(params.noteId);
        if (!context) {
            throw new AppError("Note not found", 404);
        }

        const orgMap = await this.launchShowcaseRepository.listOrganizationIdsForUsers([params.userId]);
        const organizationIds = [...(orgMap.get(params.userId) ?? new Set<string>())];

        if (context.note.author_user_id === params.userId) {
            throw new AppError("You cannot rate your own note", 400);
        }
        if (organizationIds.includes(context.entryOrganizationId)) {
            throw new AppError("You cannot rate notes on your own organization’s posts", 400);
        }

        const authorOrgMap = await this.launchShowcaseRepository.listOrganizationIdsForUsers([
            context.note.author_user_id,
        ]);
        const authorOrgs = authorOrgMap.get(context.note.author_user_id) ?? new Set<string>();
        for (const orgId of organizationIds) {
            if (authorOrgs.has(orgId)) {
                throw new AppError("You cannot rate notes from someone in your workspace", 400);
            }
        }

        const existing = await this.launchShowcaseRepository.findNoteRatingForRater(
            params.noteId,
            params.userId
        );
        if (existing) {
            throw new AppError("You have already rated this note", 400);
        }

        await this.launchShowcaseRepository.insertNoteRating(params.noteId, params.userId, params.rating);
    }

    private async userBelongsToOrganization(userId: string, organizationId: string): Promise<boolean> {
        const ids = await this.launchShowcaseRepository.listUserIdsForOrganization(organizationId);
        return ids.includes(userId);
    }
}