import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { LaunchShowcaseProductUpdateNotificationService } from "./LaunchShowcaseProductUpdateNotificationService";
import type {
    LaunchShowcaseProductUpdateCommentRow,
    LaunchShowcaseProductUpdateMetricsSnapshot,
    LaunchShowcaseProductUpdateRow,
    LaunchShowcasePublicUserBriefRow,
} from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import {
    LAUNCH_SHOWCASE_PRODUCT_REVIEW_MIN_RATINGS_FOR_AVERAGE,
} from "../utils/launchShowcase/launchShowcaseProductReviewConstants";
import { stripLinksFromRichHtml } from "../utils/content/stripLinksFromRichHtml";

export type LaunchShowcaseProductUpdateAuthorDto = {
    userId: string;
    username: string | null;
    fullName: string | null;
    avatarUrl: string | null;
    isMaker: boolean;
};

export type LaunchShowcaseProductUpdateCommentDto = {
    id: string;
    author: LaunchShowcaseProductUpdateAuthorDto;
    body: string;
    createdAt: string;
    likeCount: number;
    viewerLiked: boolean;
    replies: LaunchShowcaseProductUpdateCommentDto[];
};

export type LaunchShowcaseProductUpdateDto = {
    id: string;
    title: string | null;
    body: string;
    author: LaunchShowcaseProductUpdateAuthorDto;
    metricsSnapshot: LaunchShowcaseProductUpdateMetricsSnapshot | null;
    createdAt: string;
    updatedAt: string;
    likeCount: number;
    viewerLiked: boolean;
    commentCount: number;
    comments: LaunchShowcaseProductUpdateCommentDto[];
};

export type LaunchShowcaseProductUpdatesPageDto = {
    totalCount: number;
    limit: number;
    offset: number;
    updates: LaunchShowcaseProductUpdateDto[];
    viewerCanPost: boolean;
};

export type LaunchShowcaseProductUpdateLikeDto = {
    likeCount: number;
    viewerLiked: boolean;
};

function authorFromRow(
    user: LaunchShowcasePublicUserBriefRow | undefined,
    userId: string,
    makerUserIds: Set<string>
): LaunchShowcaseProductUpdateAuthorDto {
    return {
        userId,
        username: user?.username ?? null,
        fullName: user?.full_name ?? null,
        avatarUrl: user?.avatar_url ?? null,
        isMaker: makerUserIds.has(userId),
    };
}

function averageRatingFromReviews(
    reviews: { rating: number }[]
): number | null {
    if (reviews.length < LAUNCH_SHOWCASE_PRODUCT_REVIEW_MIN_RATINGS_FOR_AVERAGE) return null;
    const sum = reviews.reduce((acc, row) => acc + row.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
}

export class LaunchShowcaseProductUpdatesService {
    constructor(
        private readonly launchShowcaseRepository: LaunchShowcaseRepository,
        private readonly productUpdateNotificationService: LaunchShowcaseProductUpdateNotificationService
    ) {}

    async listForProductSlug(params: {
        slug: string;
        viewerUserId: string | null;
        limit: number;
        offset: number;
    }): Promise<LaunchShowcaseProductUpdatesPageDto> {
        const entry = await this.launchShowcaseRepository.findEntryBySlug(params.slug.trim().toLowerCase());
        if (!entry || entry.status !== "approved") {
            throw new AppError("Product not found", 404);
        }
        return this.listForEntry({
            entryId: entry.id,
            organizationId: entry.organization_id,
            viewerUserId: params.viewerUserId,
            limit: params.limit,
            offset: params.offset,
        });
    }

    private async listForEntry(params: {
        entryId: string;
        organizationId: string;
        viewerUserId: string | null;
        limit: number;
        offset: number;
    }): Promise<LaunchShowcaseProductUpdatesPageDto> {
        const [totalCount, rows, orgMemberIds] = await Promise.all([
            this.launchShowcaseRepository.countVisibleProductUpdatesForEntry(params.entryId),
            this.launchShowcaseRepository.listVisibleProductUpdatesForEntry(
                params.entryId,
                params.limit,
                params.offset
            ),
            this.launchShowcaseRepository.listUserIdsForOrganization(params.organizationId),
        ]);
        const makerUserIds = new Set(orgMemberIds);
        const viewerIsOrgMember = Boolean(
            params.viewerUserId && makerUserIds.has(params.viewerUserId)
        );

        const updates = await this.buildUpdateDtos({
            rows,
            makerUserIds,
            viewerUserId: params.viewerUserId,
        });

        return {
            totalCount,
            limit: params.limit,
            offset: params.offset,
            updates,
            viewerCanPost: viewerIsOrgMember,
        };
    }

    private async buildUpdateDtos(params: {
        rows: LaunchShowcaseProductUpdateRow[];
        makerUserIds: Set<string>;
        viewerUserId: string | null;
    }): Promise<LaunchShowcaseProductUpdateDto[]> {
        if (params.rows.length === 0) return [];

        const updateIds = params.rows.map((r) => r.id);
        const [comments, updateLikeCounts, updateLikedIds] = await Promise.all([
            this.launchShowcaseRepository.listVisibleProductUpdateCommentsForUpdateIds(updateIds),
            this.launchShowcaseRepository.listProductUpdateLikeCounts(updateIds),
            params.viewerUserId
                ? this.launchShowcaseRepository.listProductUpdateLikedIdsForUser(
                      params.viewerUserId,
                      updateIds
                  )
                : Promise.resolve(new Set<string>()),
        ]);

        const commentIds = comments.map((c) => c.id);
        const [commentLikeCounts, commentLikedIds] = await Promise.all([
            this.launchShowcaseRepository.listProductUpdateCommentLikeCounts(commentIds),
            params.viewerUserId
                ? this.launchShowcaseRepository.listProductUpdateCommentLikedIdsForUser(
                      params.viewerUserId,
                      commentIds
                  )
                : Promise.resolve(new Set<string>()),
        ]);

        const userIds = new Set<string>();
        for (const row of params.rows) userIds.add(row.author_user_id);
        for (const comment of comments) userIds.add(comment.author_user_id);

        const users = await this.launchShowcaseRepository.listPublicUserBriefs([...userIds]);
        const userById = new Map(users.map((u) => [u.id, u]));

        const commentsByUpdate = new Map<string, LaunchShowcaseProductUpdateCommentRow[]>();
        for (const comment of comments) {
            const list = commentsByUpdate.get(comment.update_id) ?? [];
            list.push(comment);
            commentsByUpdate.set(comment.update_id, list);
        }

        return params.rows.map((row) => {
            const updateComments = commentsByUpdate.get(row.id) ?? [];
            const threaded = this.buildCommentTree({
                comments: updateComments,
                makerUserIds: params.makerUserIds,
                userById,
                commentLikeCounts,
                commentLikedIds,
            });
            const commentCount = updateComments.length;
            const title = row.title?.trim() ? row.title.trim() : null;
            return {
                id: row.id,
                title,
                body: row.body.trim(),
                author: authorFromRow(userById.get(row.author_user_id), row.author_user_id, params.makerUserIds),
                metricsSnapshot: row.metrics_snapshot,
                createdAt: row.created_at,
                updatedAt: row.updated_at,
                likeCount: updateLikeCounts.get(row.id) ?? 0,
                viewerLiked: updateLikedIds.has(row.id),
                commentCount,
                comments: threaded,
            };
        });
    }

    private buildCommentTree(params: {
        comments: LaunchShowcaseProductUpdateCommentRow[];
        makerUserIds: Set<string>;
        userById: Map<string, LaunchShowcasePublicUserBriefRow>;
        commentLikeCounts: Map<string, number>;
        commentLikedIds: Set<string>;
    }): LaunchShowcaseProductUpdateCommentDto[] {
        const toDto = (comment: LaunchShowcaseProductUpdateCommentRow): LaunchShowcaseProductUpdateCommentDto => ({
            id: comment.id,
            author: authorFromRow(
                params.userById.get(comment.author_user_id),
                comment.author_user_id,
                params.makerUserIds
            ),
            body: comment.body.trim(),
            createdAt: comment.created_at,
            likeCount: params.commentLikeCounts.get(comment.id) ?? 0,
            viewerLiked: params.commentLikedIds.has(comment.id),
            replies: [],
        });

        const topLevel: LaunchShowcaseProductUpdateCommentDto[] = [];
        const byId = new Map<string, LaunchShowcaseProductUpdateCommentDto>();

        for (const comment of params.comments) {
            if (comment.parent_comment_id) continue;
            const dto = toDto(comment);
            topLevel.push(dto);
            byId.set(comment.id, dto);
        }
        for (const comment of params.comments) {
            if (!comment.parent_comment_id) continue;
            const parent = byId.get(comment.parent_comment_id);
            if (!parent) continue;
            parent.replies.push(toDto(comment));
        }
        return topLevel;
    }

    async createUpdate(params: {
        entryId: string;
        organizationId: string;
        userId: string;
        title: string | null;
        body: string;
        captureMetricsSnapshot: boolean;
    }): Promise<LaunchShowcaseProductUpdateDto> {
        const entry = await this.launchShowcaseRepository.findEntryById(params.entryId);
        if (!entry || entry.organization_id !== params.organizationId || entry.status !== "approved") {
            throw new AppError("Product not found", 404);
        }
        if (!(await this.userBelongsToOrganization(params.userId, params.organizationId))) {
            throw new AppError("Product not found", 404);
        }

        let metricsSnapshot: LaunchShowcaseProductUpdateMetricsSnapshot | null = null;
        if (params.captureMetricsSnapshot) {
            const [followerCount, reviews] = await Promise.all([
                this.launchShowcaseRepository.countFollowersForEntry(entry.id),
                this.launchShowcaseRepository.listVisibleProductReviewsForEntry(entry.id),
            ]);
            metricsSnapshot = {
                followerCount,
                reviewCount: reviews.length,
                averageRating: averageRatingFromReviews(reviews),
            };
        }

        const title =
            params.title && params.title.trim().length > 0 ? params.title.trim() : null;
        const row = await this.launchShowcaseRepository.insertProductUpdate({
            entryId: entry.id,
            authorUserId: params.userId,
            title,
            body: stripLinksFromRichHtml(params.body.trim()),
            metricsSnapshot,
        });

        const orgMemberIds = await this.launchShowcaseRepository.listUserIdsForOrganization(
            params.organizationId
        );
        const makerUserIds = new Set(orgMemberIds);
        const [dto] = await this.buildUpdateDtos({
            rows: [row],
            makerUserIds,
            viewerUserId: params.userId,
        });
        if (!dto) {
            throw new AppError("Update could not be loaded", 500);
        }

        void this.productUpdateNotificationService.notifyFollowersOnNewUpdate({
            entryId: entry.id,
            productProfileId: entry.product_profile_id,
            entrySlug: entry.slug,
            publisherUserId: params.userId,
            updateTitle: dto.title,
        });

        return dto;
    }

    async patchUpdate(params: {
        updateId: string;
        userId: string;
        title?: string | null;
        body?: string;
    }): Promise<LaunchShowcaseProductUpdateDto> {
        const context = await this.requireMutableUpdateContext(params.updateId);
        if (!(await this.canModifyUpdate(params.userId, context))) {
            throw new AppError("Forbidden", 403);
        }

        const patch: { title?: string | null; body?: string } = {};
        if (params.title !== undefined) {
            const trimmed = params.title?.trim() ?? "";
            patch.title = trimmed.length > 0 ? trimmed : null;
        }
        if (params.body !== undefined) {
            patch.body = stripLinksFromRichHtml(params.body.trim());
        }

        const row = await this.launchShowcaseRepository.updateProductUpdate(params.updateId, patch);
        const orgMemberIds = await this.launchShowcaseRepository.listUserIdsForOrganization(
            context.organizationId
        );
        const [dto] = await this.buildUpdateDtos({
            rows: [row],
            makerUserIds: new Set(orgMemberIds),
            viewerUserId: params.userId,
        });
        if (!dto) {
            throw new AppError("Update could not be loaded", 500);
        }
        return dto;
    }

    async deleteUpdate(params: { updateId: string; userId: string }): Promise<void> {
        const context = await this.requireMutableUpdateContext(params.updateId);
        if (!(await this.canModifyUpdate(params.userId, context))) {
            throw new AppError("Forbidden", 403);
        }
        await this.launchShowcaseRepository.softDeleteProductUpdate(params.updateId);
    }

    async likeUpdate(params: { updateId: string; userId: string }): Promise<LaunchShowcaseProductUpdateLikeDto> {
        await this.requireVisibleApprovedUpdate(params.updateId);
        await this.launchShowcaseRepository.insertProductUpdateLike(params.updateId, params.userId);
        const likeCount = await this.launchShowcaseRepository.countProductUpdateLikes(params.updateId);
        return { likeCount, viewerLiked: true };
    }

    async unlikeUpdate(params: { updateId: string; userId: string }): Promise<LaunchShowcaseProductUpdateLikeDto> {
        await this.requireVisibleApprovedUpdate(params.updateId);
        await this.launchShowcaseRepository.deleteProductUpdateLike(params.updateId, params.userId);
        const likeCount = await this.launchShowcaseRepository.countProductUpdateLikes(params.updateId);
        return { likeCount, viewerLiked: false };
    }

    async createComment(params: {
        updateId: string;
        userId: string;
        body: string;
    }): Promise<LaunchShowcaseProductUpdateCommentDto> {
        const updateContext = await this.launchShowcaseRepository.getProductUpdateEntryContext(params.updateId);
        if (!updateContext || updateContext.entryStatus !== "approved" || updateContext.deleted) {
            throw new AppError("Update not found", 404);
        }

        const comment = await this.launchShowcaseRepository.insertProductUpdateComment({
            updateId: params.updateId,
            authorUserId: params.userId,
            parentCommentId: null,
            body: params.body.trim(),
        });

        void this.productUpdateNotificationService.notifyListingOnNewComment({
            organizationId: updateContext.organizationId,
            entrySlug: updateContext.entrySlug,
            commenterUserId: params.userId,
        });

        return this.loadSingleCommentDto(params.updateId, comment, params.userId);
    }

    async createReply(params: {
        commentId: string;
        userId: string;
        body: string;
    }): Promise<LaunchShowcaseProductUpdateCommentDto> {
        const parentContext = await this.launchShowcaseRepository.getProductUpdateCommentContext(
            params.commentId
        );
        if (
            !parentContext ||
            parentContext.entryStatus !== "approved" ||
            parentContext.deleted ||
            parentContext.parentCommentId != null
        ) {
            throw new AppError("Comment not found", 404);
        }

        const comment = await this.launchShowcaseRepository.insertProductUpdateComment({
            updateId: parentContext.updateId,
            authorUserId: params.userId,
            parentCommentId: params.commentId,
            body: params.body.trim(),
        });

        const updateContext = await this.launchShowcaseRepository.getProductUpdateEntryContext(
            parentContext.updateId
        );
        if (updateContext) {
            void this.productUpdateNotificationService.notifyParentAuthorOnReply({
                parentAuthorUserId: parentContext.authorUserId,
                replyAuthorUserId: params.userId,
                entrySlug: updateContext.entrySlug,
            });
        }

        return this.loadSingleCommentDto(parentContext.updateId, comment, params.userId);
    }

    async deleteComment(params: { commentId: string; userId: string }): Promise<void> {
        const context = await this.launchShowcaseRepository.getProductUpdateCommentContext(params.commentId);
        if (!context || context.entryStatus !== "approved" || context.deleted) {
            throw new AppError("Comment not found", 404);
        }
        const canDelete =
            context.authorUserId === params.userId ||
            (await this.userBelongsToOrganization(params.userId, context.organizationId));
        if (!canDelete) {
            throw new AppError("Forbidden", 403);
        }
        await this.launchShowcaseRepository.softDeleteProductUpdateComment(params.commentId);
    }

    async likeComment(params: {
        commentId: string;
        userId: string;
    }): Promise<LaunchShowcaseProductUpdateLikeDto> {
        await this.requireVisibleApprovedComment(params.commentId);
        await this.launchShowcaseRepository.insertProductUpdateCommentLike(params.commentId, params.userId);
        const likeCount = await this.launchShowcaseRepository.countProductUpdateCommentLikes(params.commentId);
        return { likeCount, viewerLiked: true };
    }

    async unlikeComment(params: {
        commentId: string;
        userId: string;
    }): Promise<LaunchShowcaseProductUpdateLikeDto> {
        await this.requireVisibleApprovedComment(params.commentId);
        await this.launchShowcaseRepository.deleteProductUpdateCommentLike(params.commentId, params.userId);
        const likeCount = await this.launchShowcaseRepository.countProductUpdateCommentLikes(params.commentId);
        return { likeCount, viewerLiked: false };
    }

    private async loadSingleCommentDto(
        updateId: string,
        comment: LaunchShowcaseProductUpdateCommentRow,
        viewerUserId: string
    ): Promise<LaunchShowcaseProductUpdateCommentDto> {
        const updateContext = await this.launchShowcaseRepository.getProductUpdateEntryContext(updateId);
        if (!updateContext) {
            throw new AppError("Update not found", 404);
        }
        const orgMemberIds = await this.launchShowcaseRepository.listUserIdsForOrganization(
            updateContext.organizationId
        );
        const makerUserIds = new Set(orgMemberIds);
        const [users, commentLikeCounts, commentLikedIds] = await Promise.all([
            this.launchShowcaseRepository.listPublicUserBriefs([comment.author_user_id]),
            this.launchShowcaseRepository.listProductUpdateCommentLikeCounts([comment.id]),
            this.launchShowcaseRepository.listProductUpdateCommentLikedIdsForUser(viewerUserId, [
                comment.id,
            ]),
        ]);
        const userById = new Map(users.map((u) => [u.id, u]));
        return {
            id: comment.id,
            author: authorFromRow(userById.get(comment.author_user_id), comment.author_user_id, makerUserIds),
            body: comment.body.trim(),
            createdAt: comment.created_at,
            likeCount: commentLikeCounts.get(comment.id) ?? 0,
            viewerLiked: commentLikedIds.has(comment.id),
            replies: [],
        };
    }

    private async requireVisibleApprovedUpdate(updateId: string): Promise<void> {
        const context = await this.launchShowcaseRepository.getProductUpdateEntryContext(updateId);
        if (!context || context.entryStatus !== "approved" || context.deleted) {
            throw new AppError("Update not found", 404);
        }
    }

    private async requireVisibleApprovedComment(commentId: string): Promise<void> {
        const context = await this.launchShowcaseRepository.getProductUpdateCommentContext(commentId);
        if (!context || context.entryStatus !== "approved" || context.deleted) {
            throw new AppError("Comment not found", 404);
        }
    }

    private async requireMutableUpdateContext(updateId: string): Promise<{
        organizationId: string;
        authorUserId: string;
        entryStatus: string;
        deleted: boolean;
    }> {
        const context = await this.launchShowcaseRepository.getProductUpdateEntryContext(updateId);
        if (!context || context.entryStatus !== "approved" || context.deleted) {
            throw new AppError("Update not found", 404);
        }
        return context;
    }

    private async canModifyUpdate(
        userId: string,
        context: { organizationId: string; authorUserId: string }
    ): Promise<boolean> {
        if (context.authorUserId === userId) return true;
        return this.userBelongsToOrganization(userId, context.organizationId);
    }

    private async userBelongsToOrganization(userId: string, organizationId: string): Promise<boolean> {
        const ids = await this.launchShowcaseRepository.listUserIdsForOrganization(organizationId);
        return ids.includes(userId);
    }
}