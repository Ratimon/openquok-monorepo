import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type {
    LaunchShowcaseProductReviewReplyRow,
    LaunchShowcaseProductReviewRow,
    LaunchShowcasePublicUserBriefRow,
} from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import {
    LAUNCH_SHOWCASE_PRODUCT_REVIEW_MIN_RATINGS_FOR_AVERAGE,
    LAUNCH_SHOWCASE_PRODUCT_REVIEW_REPORT_AUTO_HIDE_THRESHOLD,
} from "../utils/launchShowcase/launchShowcaseProductReviewConstants";

export type LaunchShowcaseProductReviewAuthorDto = {
    userId: string;
    username: string | null;
    fullName: string | null;
    avatarUrl: string | null;
};

export type LaunchShowcaseProductReviewReplyDto = {
    id: string;
    author: LaunchShowcaseProductReviewAuthorDto;
    body: string;
    createdAt: string;
};

export type LaunchShowcaseProductReviewDto = {
    id: string;
    rating: number;
    body: string | null;
    author: LaunchShowcaseProductReviewAuthorDto;
    createdAt: string;
    makerReply: LaunchShowcaseProductReviewReplyDto | null;
    viewerReported: boolean;
};

export type LaunchShowcaseProductReviewsPageDto = {
    summary: {
        reviewCount: number;
        ratingCount: number;
        averageRating: number | null;
        makerRepliedReviewCount: number;
    };
    reviews: LaunchShowcaseProductReviewDto[];
    viewerReview: { rating: number; body: string | null } | null;
    viewerCanReview: boolean;
    viewerCanReplyAsMaker: boolean;
};

function hasWrittenReview(body: string | null | undefined): boolean {
    return Boolean(body?.trim());
}

function authorFromRow(
    user: LaunchShowcasePublicUserBriefRow | undefined,
    userId: string
): LaunchShowcaseProductReviewAuthorDto {
    return {
        userId,
        username: user?.username ?? null,
        fullName: user?.full_name ?? null,
        avatarUrl: user?.avatar_url ?? null,
    };
}

function averageRating(rows: LaunchShowcaseProductReviewRow[]): number | null {
    if (rows.length < LAUNCH_SHOWCASE_PRODUCT_REVIEW_MIN_RATINGS_FOR_AVERAGE) return null;
    const sum = rows.reduce((acc, row) => acc + row.rating, 0);
    return Math.round((sum / rows.length) * 10) / 10;
}

export class LaunchShowcaseProductReviewsService {
    constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

    async listForProductSlug(params: {
        slug: string;
        viewerUserId: string | null;
    }): Promise<LaunchShowcaseProductReviewsPageDto> {
        const entry = await this.launchShowcaseRepository.findEntryBySlug(params.slug.trim().toLowerCase());
        if (!entry || entry.status !== "approved") {
            throw new AppError("Product not found", 404);
        }
        return this.listForEntry({ entryId: entry.id, organizationId: entry.organization_id, viewerUserId: params.viewerUserId });
    }

    private async listForEntry(params: {
        entryId: string;
        organizationId: string;
        viewerUserId: string | null;
    }): Promise<LaunchShowcaseProductReviewsPageDto> {
        const reviews = await this.launchShowcaseRepository.listVisibleProductReviewsForEntry(params.entryId);
        const replies = await this.launchShowcaseRepository.listProductReviewRepliesForReviewIds(
            reviews.map((r) => r.id)
        );
        const replyByReview = new Map<string, LaunchShowcaseProductReviewReplyRow>();
        for (const reply of replies) {
            replyByReview.set(reply.review_id, reply);
        }

        const userIds = new Set<string>();
        for (const review of reviews) {
            userIds.add(review.author_user_id);
            const reply = replyByReview.get(review.id);
            if (reply) userIds.add(reply.author_user_id);
        }

        const users = await this.launchShowcaseRepository.listPublicUserBriefs([...userIds]);
        const userById = new Map(users.map((u) => [u.id, u]));

        let viewerReportedIds = new Set<string>();
        let viewerReview: LaunchShowcaseProductReviewRow | null = null;
        if (params.viewerUserId) {
            viewerReportedIds = await this.launchShowcaseRepository.listProductReviewReportedIdsForUser(
                params.viewerUserId,
                reviews.map((r) => r.id)
            );
            viewerReview = await this.launchShowcaseRepository.findProductReviewForAuthor(
                params.entryId,
                params.viewerUserId
            );
        }

        const reviewDtos: LaunchShowcaseProductReviewDto[] = reviews.map((review) => {
            const reply = replyByReview.get(review.id);
            return {
                id: review.id,
                rating: review.rating,
                body: review.body?.trim() ? review.body.trim() : null,
                author: authorFromRow(userById.get(review.author_user_id), review.author_user_id),
                createdAt: review.created_at,
                makerReply: reply
                    ? {
                          id: reply.id,
                          author: authorFromRow(userById.get(reply.author_user_id), reply.author_user_id),
                          body: reply.body,
                          createdAt: reply.created_at,
                      }
                    : null,
                viewerReported: viewerReportedIds.has(review.id),
            };
        });

        const writtenCount = reviews.filter((r) => hasWrittenReview(r.body)).length;
        const makerRepliedReviewCount = reviews.filter((r) => replyByReview.has(r.id)).length;

        const viewerIsOrgMember = params.viewerUserId
            ? await this.userBelongsToOrganization(params.viewerUserId, params.organizationId)
            : false;

        return {
            summary: {
                reviewCount: writtenCount,
                ratingCount: reviews.length,
                averageRating: averageRating(reviews),
                makerRepliedReviewCount,
            },
            reviews: reviewDtos,
            viewerReview: viewerReview
                ? {
                      rating: viewerReview.rating,
                      body: viewerReview.body?.trim() ? viewerReview.body.trim() : null,
                  }
                : null,
            viewerCanReview: Boolean(params.viewerUserId) && !viewerIsOrgMember,
            viewerCanReplyAsMaker: viewerIsOrgMember,
        };
    }

    async upsertReview(params: {
        slug: string;
        userId: string;
        rating: number;
        body: string | null;
    }): Promise<LaunchShowcaseProductReviewDto> {
        const entry = await this.launchShowcaseRepository.findEntryBySlug(params.slug.trim().toLowerCase());
        if (!entry || entry.status !== "approved") {
            throw new AppError("Product not found", 404);
        }
        if (await this.userBelongsToOrganization(params.userId, entry.organization_id)) {
            throw new AppError("You cannot review your own product", 400);
        }

        const review = await this.launchShowcaseRepository.upsertProductReview({
            entryId: entry.id,
            authorUserId: params.userId,
            rating: params.rating,
            body: params.body,
        });

        const page = await this.listForEntry({
            entryId: entry.id,
            organizationId: entry.organization_id,
            viewerUserId: params.userId,
        });
        const dto = page.reviews.find((r) => r.id === review.id);
        if (!dto) {
            throw new AppError("Review could not be loaded", 500);
        }
        return dto;
    }

    async upsertMakerReply(params: {
        reviewId: string;
        userId: string;
        body: string;
    }): Promise<LaunchShowcaseProductReviewReplyDto> {
        const context = await this.launchShowcaseRepository.getProductReviewEntryContext(params.reviewId);
        if (!context || context.entryStatus !== "approved" || context.reviewHidden) {
            throw new AppError("Review not found", 404);
        }
        if (!(await this.userBelongsToOrganization(params.userId, context.organizationId))) {
            throw new AppError("Only the product workspace can reply to reviews", 403);
        }

        const reply = await this.launchShowcaseRepository.upsertProductReviewReply({
            reviewId: params.reviewId,
            authorUserId: params.userId,
            body: params.body.trim(),
        });

        const users = await this.launchShowcaseRepository.listPublicUserBriefs([params.userId]);
        const user = users[0];
        return {
            id: reply.id,
            author: authorFromRow(user, params.userId),
            body: reply.body,
            createdAt: reply.created_at,
        };
    }

    async reportReview(params: {
        reviewId: string;
        userId: string;
        reason: string | null;
    }): Promise<void> {
        const context = await this.launchShowcaseRepository.getProductReviewEntryContext(params.reviewId);
        if (!context || context.entryStatus !== "approved" || context.reviewHidden) {
            throw new AppError("Review not found", 404);
        }
        if (context.authorUserId === params.userId) {
            throw new AppError("You cannot report your own review", 400);
        }
        if (await this.userBelongsToOrganization(params.userId, context.organizationId)) {
            throw new AppError("Workspace members cannot report reviews on their listing", 400);
        }

        const inserted = await this.launchShowcaseRepository.insertProductReviewReport({
            reviewId: params.reviewId,
            reporterUserId: params.userId,
            reason: params.reason,
        });
        if (!inserted) {
            throw new AppError("You already reported this review", 400);
        }

        const reportCount = await this.launchShowcaseRepository.incrementProductReviewReportCount(params.reviewId);
        if (reportCount >= LAUNCH_SHOWCASE_PRODUCT_REVIEW_REPORT_AUTO_HIDE_THRESHOLD) {
            await this.launchShowcaseRepository.hideProductReview(params.reviewId);
        }
    }

    private async userBelongsToOrganization(userId: string, organizationId: string): Promise<boolean> {
        const ids = await this.launchShowcaseRepository.listUserIdsForOrganization(organizationId);
        return ids.includes(userId);
    }
}