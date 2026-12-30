import { Router } from "express";

import { launchShowcaseController } from "../controllers/index";
import { optionalAuthWithRoles, requireFullAuth, requireFullAuthWithRoles, requirePlatformAdmin } from "../guards";
import { supabaseAnonClient } from "../connections/index";
import { userRepository, rbacRepository } from "../repositories/index";
import { validateRequest } from "../middlewares/validateRequest";
import {
    launchShowcaseAdminCreateClaimBodySchema,
    launchShowcaseAdminReviewBodySchema,
    launchShowcaseClaimIdParamSchema,
    launchShowcaseClaimPublicQuerySchema,
    launchShowcaseCreateNoteBodySchema,
    launchShowcaseEntryIdParamSchema,
    launchShowcaseNoteIdParamSchema,
    launchShowcasePostGroupIdParamSchema,
    launchShowcaseQueueEntryBodySchema,
    launchShowcaseRateNoteBodySchema,
    launchShowcaseSlugAvailabilityQuerySchema,
    launchShowcaseSlugParamSchema,
    launchShowcasePreviewShareTokenParamSchema,
    launchShowcaseUpsertEntryBodySchema,
    launchShowcaseImportPostBodySchema,
    launchShowcasePreviewOwnedPostBodySchema,
    launchShowcaseProductReviewIdParamSchema,
    launchShowcaseProductReviewReplyBodySchema,
    launchShowcaseProductReviewReportBodySchema,
    launchShowcaseUpsertProductReviewBodySchema,
    launchShowcaseProductUpdatesListQuerySchema,
    launchShowcaseProductUpdateIdParamSchema,
    launchShowcaseProductUpdateCommentIdParamSchema,
    launchShowcaseCreateProductUpdateBodySchema,
    launchShowcasePatchProductUpdateBodySchema,
    launchShowcaseProductUpdateCommentBodySchema,
    launchShowcaseEmbedQuerySchema,
    launchShowcaseShowcasePostIdParamSchema,
    launchShowcaseEntryShowcasePostParamSchema,
} from "../data/schemas/launchShowcaseSchemas";
import { z } from "zod";

type LaunchShowcaseRouter = ReturnType<typeof Router>;

const launchShowcaseRouter: LaunchShowcaseRouter = Router();
const auth = requireFullAuth(supabaseAnonClient);
const optionalAuth = optionalAuthWithRoles(supabaseAnonClient, userRepository, rbacRepository);
const authWithRoles = requireFullAuthWithRoles(supabaseAnonClient, userRepository, rbacRepository);
const platformAdmin = requirePlatformAdmin;

const organizationIdQuerySchema = z.object({
    organizationId: z.string().uuid(),
});

launchShowcaseRouter.get("/chart", optionalAuth, launchShowcaseController.getChart);

launchShowcaseRouter.get(
    "/embed",
    validateRequest({ query: launchShowcaseEmbedQuerySchema }),
    launchShowcaseController.getPostEmbed
);

launchShowcaseRouter.get(
    "/posts/:postId/preview-image",
    validateRequest({ params: launchShowcaseShowcasePostIdParamSchema }),
    launchShowcaseController.getShowcasePostPreviewImage
);

launchShowcaseRouter.get(
    "/claims/:claimId",
    validateRequest({
        params: launchShowcaseClaimIdParamSchema,
        query: launchShowcaseClaimPublicQuerySchema,
    }),
    launchShowcaseController.getPublicClaim
);

launchShowcaseRouter.get(
    "/products/preview/:token",
    validateRequest({ params: launchShowcasePreviewShareTokenParamSchema }),
    launchShowcaseController.getProductByPreviewShareToken
);

launchShowcaseRouter.get("/products/tags", launchShowcaseController.listProductTags);

launchShowcaseRouter.get("/products", launchShowcaseController.listProducts);

launchShowcaseRouter.get(
    "/products/:slug",
    optionalAuth,
    validateRequest({ params: launchShowcaseSlugParamSchema }),
    launchShowcaseController.getProductBySlug
);

launchShowcaseRouter.get(
    "/products/:slug/reviews",
    optionalAuth,
    validateRequest({ params: launchShowcaseSlugParamSchema }),
    launchShowcaseController.listProductReviews
);

launchShowcaseRouter.put(
    "/products/:slug/reviews",
    auth,
    validateRequest({
        params: launchShowcaseSlugParamSchema,
        body: launchShowcaseUpsertProductReviewBodySchema,
    }),
    launchShowcaseController.upsertProductReview
);

launchShowcaseRouter.get(
    "/products/:slug/updates",
    optionalAuth,
    validateRequest({
        params: launchShowcaseSlugParamSchema,
        query: launchShowcaseProductUpdatesListQuerySchema,
    }),
    launchShowcaseController.listProductUpdates
);

launchShowcaseRouter.post(
    "/entries/:entryId/updates",
    auth,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        query: organizationIdQuerySchema,
        body: launchShowcaseCreateProductUpdateBodySchema,
    }),
    launchShowcaseController.createProductUpdate
);

launchShowcaseRouter.patch(
    "/product-updates/:updateId",
    auth,
    validateRequest({
        params: launchShowcaseProductUpdateIdParamSchema,
        body: launchShowcasePatchProductUpdateBodySchema,
    }),
    launchShowcaseController.patchProductUpdate
);

launchShowcaseRouter.delete(
    "/product-updates/:updateId",
    auth,
    validateRequest({ params: launchShowcaseProductUpdateIdParamSchema }),
    launchShowcaseController.deleteProductUpdate
);

launchShowcaseRouter.post(
    "/product-updates/:updateId/like",
    auth,
    validateRequest({ params: launchShowcaseProductUpdateIdParamSchema }),
    launchShowcaseController.likeProductUpdate
);

launchShowcaseRouter.delete(
    "/product-updates/:updateId/like",
    auth,
    validateRequest({ params: launchShowcaseProductUpdateIdParamSchema }),
    launchShowcaseController.unlikeProductUpdate
);

launchShowcaseRouter.post(
    "/product-updates/:updateId/comments",
    auth,
    validateRequest({
        params: launchShowcaseProductUpdateIdParamSchema,
        body: launchShowcaseProductUpdateCommentBodySchema,
    }),
    launchShowcaseController.createProductUpdateComment
);

launchShowcaseRouter.post(
    "/product-update-comments/:commentId/replies",
    auth,
    validateRequest({
        params: launchShowcaseProductUpdateCommentIdParamSchema,
        body: launchShowcaseProductUpdateCommentBodySchema,
    }),
    launchShowcaseController.createProductUpdateCommentReply
);

launchShowcaseRouter.delete(
    "/product-update-comments/:commentId",
    auth,
    validateRequest({ params: launchShowcaseProductUpdateCommentIdParamSchema }),
    launchShowcaseController.deleteProductUpdateComment
);

launchShowcaseRouter.post(
    "/product-update-comments/:commentId/like",
    auth,
    validateRequest({ params: launchShowcaseProductUpdateCommentIdParamSchema }),
    launchShowcaseController.likeProductUpdateComment
);

launchShowcaseRouter.delete(
    "/product-update-comments/:commentId/like",
    auth,
    validateRequest({ params: launchShowcaseProductUpdateCommentIdParamSchema }),
    launchShowcaseController.unlikeProductUpdateComment
);

launchShowcaseRouter.get(
    "/entries/slug-availability",
    auth,
    validateRequest({ query: launchShowcaseSlugAvailabilityQuerySchema }),
    launchShowcaseController.getSlugAvailability
);

launchShowcaseRouter.get(
    "/entries",
    auth,
    validateRequest({ query: organizationIdQuerySchema }),
    launchShowcaseController.listWorkspaceEntries
);

launchShowcaseRouter.delete(
    "/entries/:entryId",
    auth,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        query: organizationIdQuerySchema,
    }),
    launchShowcaseController.deleteWorkspaceEntry
);

launchShowcaseRouter.get(
    "/entitlements",
    auth,
    validateRequest({ query: organizationIdQuerySchema }),
    launchShowcaseController.getWorkspaceEntitlements
);

launchShowcaseRouter.get(
    "/workspace-settings",
    auth,
    validateRequest({ query: organizationIdQuerySchema }),
    launchShowcaseController.getWorkspaceSettings
);

launchShowcaseRouter.patch(
    "/workspace-settings",
    auth,
    validateRequest({ query: organizationIdQuerySchema }),
    launchShowcaseController.updateWorkspaceSettings
);

launchShowcaseRouter.get(
    "/owner/:slug/overview",
    auth,
    validateRequest({ params: launchShowcaseSlugParamSchema, query: organizationIdQuerySchema }),
    launchShowcaseController.getOwnerOverview
);

launchShowcaseRouter.get("/creators/:username/top-posts", launchShowcaseController.getCreatorTopPosts);

launchShowcaseRouter.get(
    "/creators/:username/helpful-notes",
    launchShowcaseController.getCreatorHelpfulNotes
);

launchShowcaseRouter.get(
    "/entries/submit-gate",
    auth,
    validateRequest({ query: organizationIdQuerySchema }),
    launchShowcaseController.getSubmitGate
);

launchShowcaseRouter.put(
    "/entries",
    auth,
    validateRequest({ query: organizationIdQuerySchema, body: launchShowcaseUpsertEntryBodySchema }),
    launchShowcaseController.upsertWorkspaceEntry
);

launchShowcaseRouter.post(
    "/entries/preview-owned-post",
    auth,
    validateRequest({
        query: organizationIdQuerySchema,
        body: launchShowcasePreviewOwnedPostBodySchema,
    }),
    launchShowcaseController.previewOwnedPostForSubmit
);

launchShowcaseRouter.post(
    "/entries/:entryId/queue",
    auth,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        query: organizationIdQuerySchema,
        body: launchShowcaseQueueEntryBodySchema,
    }),
    launchShowcaseController.queueWorkspaceEntry
);

launchShowcaseRouter.post(
    "/entries/:entryId/import-post",
    auth,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        query: organizationIdQuerySchema,
        body: launchShowcaseImportPostBodySchema,
    }),
    launchShowcaseController.importPostToWorkspaceEntry
);

launchShowcaseRouter.delete(
    "/entries/:entryId/showcase-posts/:showcasePostId",
    auth,
    validateRequest({
        params: launchShowcaseEntryShowcasePostParamSchema,
        query: organizationIdQuerySchema,
    }),
    launchShowcaseController.deleteListedShowcasePost
);

launchShowcaseRouter.get(
    "/entries/:entryId/preview-share",
    auth,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        query: organizationIdQuerySchema,
    }),
    launchShowcaseController.getEntryPreviewShare
);

launchShowcaseRouter.post(
    "/entries/:entryId/preview-share",
    auth,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        query: organizationIdQuerySchema,
    }),
    launchShowcaseController.createOrRotateEntryPreviewShare
);

launchShowcaseRouter.delete(
    "/entries/:entryId/preview-share",
    auth,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        query: organizationIdQuerySchema,
    }),
    launchShowcaseController.disableEntryPreviewShare
);

launchShowcaseRouter.get(
    "/admin/entries",
    authWithRoles,
    platformAdmin,
    launchShowcaseController.listAdminQueue
);

launchShowcaseRouter.patch(
    "/admin/entries/:entryId/review",
    authWithRoles,
    platformAdmin,
    validateRequest({
        params: launchShowcaseEntryIdParamSchema,
        body: launchShowcaseAdminReviewBodySchema,
    }),
    launchShowcaseController.reviewAdminEntry
);

launchShowcaseRouter.get(
    "/admin/claims",
    authWithRoles,
    platformAdmin,
    launchShowcaseController.listAdminClaims
);

launchShowcaseRouter.post(
    "/admin/claims",
    authWithRoles,
    platformAdmin,
    validateRequest({ body: launchShowcaseAdminCreateClaimBodySchema }),
    launchShowcaseController.createAdminClaim
);

launchShowcaseRouter.patch(
    "/admin/claims/:claimId/sent",
    authWithRoles,
    platformAdmin,
    validateRequest({ params: launchShowcaseClaimIdParamSchema }),
    launchShowcaseController.markAdminClaimSent
);

launchShowcaseRouter.post(
    "/entries/:entryId/follow",
    auth,
    validateRequest({ params: launchShowcaseEntryIdParamSchema }),
    launchShowcaseController.followEntry
);

launchShowcaseRouter.delete(
    "/entries/:entryId/follow",
    auth,
    validateRequest({ params: launchShowcaseEntryIdParamSchema }),
    launchShowcaseController.unfollowEntry
);

launchShowcaseRouter.get(
    "/post-groups/:postGroupId/notes",
    optionalAuth,
    validateRequest({ params: launchShowcasePostGroupIdParamSchema }),
    launchShowcaseController.listPostGroupNotes
);

launchShowcaseRouter.post(
    "/post-groups/:postGroupId/notes",
    auth,
    validateRequest({
        params: launchShowcasePostGroupIdParamSchema,
        query: organizationIdQuerySchema,
        body: launchShowcaseCreateNoteBodySchema,
    }),
    launchShowcaseController.createPostGroupNote
);

launchShowcaseRouter.post(
    "/notes/:noteId/ratings",
    auth,
    validateRequest({
        params: launchShowcaseNoteIdParamSchema,
        body: launchShowcaseRateNoteBodySchema,
    }),
    launchShowcaseController.rateNote
);

launchShowcaseRouter.post(
    "/product-reviews/:reviewId/reply",
    auth,
    validateRequest({
        params: launchShowcaseProductReviewIdParamSchema,
        body: launchShowcaseProductReviewReplyBodySchema,
    }),
    launchShowcaseController.replyToProductReview
);

launchShowcaseRouter.post(
    "/product-reviews/:reviewId/report",
    auth,
    validateRequest({
        params: launchShowcaseProductReviewIdParamSchema,
        body: launchShowcaseProductReviewReportBodySchema,
    }),
    launchShowcaseController.reportProductReview
);

export { launchShowcaseRouter };