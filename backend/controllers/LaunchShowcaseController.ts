import type { Request, Response, NextFunction } from "express";

import {
    launchShowcaseAdminCreateClaimBodySchema,
    launchShowcaseAdminReviewBodySchema,
    launchShowcaseChartQuerySchema,
    launchShowcaseProductCatalogQuerySchema,
    launchShowcaseProductTagsQuerySchema,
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
import { MetaOEmbedError, fetchMetaOEmbed } from "../integrations/providers/meta/metaOEmbed";
import type { AuthenticatedRequest } from "../guards";
import type { LaunchShowcaseCommunityService } from "../services/LaunchShowcaseCommunityService";
import type { LaunchShowcaseEntriesService } from "../services/LaunchShowcaseEntriesService";
import type { LaunchShowcaseService } from "../services/LaunchShowcaseService";
import type { LaunchShowcaseBillingService } from "../services/LaunchShowcaseBillingService";
import type { LaunchShowcaseWorkspaceService } from "../services/LaunchShowcaseWorkspaceService";
import type { LaunchShowcaseClaimsService } from "../services/LaunchShowcaseClaimsService";
import type { LaunchShowcaseProductReviewsService } from "../services/LaunchShowcaseProductReviewsService";
import type { LaunchShowcaseProductUpdatesService } from "../services/LaunchShowcaseProductUpdatesService";
import type { IntegrationConnectionService } from "../services/IntegrationConnectionService";
import { OrganizationForbiddenError } from "../errors/OrganizationError";
import { UserAuthorizationError, UserValidationError } from "../errors/UserError";
import { z } from "zod";

const organizationIdQuerySchema = z.object({
    organizationId: z.string().uuid(),
});

export class LaunchShowcaseController {
    constructor(
        private readonly launchShowcaseService: LaunchShowcaseService,
        private readonly launchShowcaseEntriesService: LaunchShowcaseEntriesService,
        private readonly launchShowcaseCommunityService: LaunchShowcaseCommunityService,
        private readonly integrationConnectionService: IntegrationConnectionService,
        private readonly launchShowcaseBillingService: LaunchShowcaseBillingService,
        private readonly launchShowcaseWorkspaceService: LaunchShowcaseWorkspaceService,
        private readonly launchShowcaseClaimsService: LaunchShowcaseClaimsService,
        private readonly launchShowcaseProductReviewsService: LaunchShowcaseProductReviewsService,
        private readonly launchShowcaseProductUpdatesService: LaunchShowcaseProductUpdatesService
    ) {}

    listProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const parsed = launchShowcaseProductCatalogQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                res.status(400).json({
                    success: false,
                    message: parsed.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }

            const tagSlugsFromCsv = parsed.data.tags;
            const catalog = await this.launchShowcaseService.listPublicProductCatalog({
                search: parsed.data.q,
                tagSlug: parsed.data.tag,
                tagSlugs: tagSlugsFromCsv,
                launchSku: parsed.data.launchSku,
                sort: parsed.data.sort,
                limit: parsed.data.limit,
                offset: parsed.data.offset,
            });

            res.status(200).json({
                success: true,
                data: catalog,
            });
        } catch (error) {
            next(error);
        }
    };

    listProductTags = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const parsed = launchShowcaseProductTagsQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                res.status(400).json({
                    success: false,
                    message: parsed.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }

            const tags = await this.launchShowcaseService.listPublicProductTags(parsed.data.limit);

            res.status(200).json({
                success: true,
                data: { tags },
            });
        } catch (error) {
            next(error);
        }
    };

    getChart = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const parsed = launchShowcaseChartQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                res.status(400).json({
                    success: false,
                    message: parsed.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }

            const authReq = req as AuthenticatedRequest;
            const chart = await this.launchShowcaseService.listPublicChart({
                windowDays: parsed.data.windowDays,
                tab: parsed.data.tab,
                platform: parsed.data.platform,
                search: parsed.data.search,
                limit: parsed.data.limit,
                offset: parsed.data.offset,
                viewerUserId: authReq.user?.id ?? null,
            });

            res.status(200).json({
                success: true,
                data: chart,
            });
        } catch (error) {
            next(error);
        }
    };

    getPostEmbed = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const parsed = launchShowcaseEmbedQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                res.status(400).json({
                    success: false,
                    message: parsed.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }

            try {
                const embed = await fetchMetaOEmbed(parsed.data.url);
                res.status(200).json({
                    success: true,
                    data: embed,
                });
            } catch (error) {
                if (error instanceof MetaOEmbedError) {
                    const status =
                        error.code === "invalid_url" || error.code === "unsupported_platform" ? 400 : 502;
                    res.status(status).json({ success: false, message: error.message });
                    return;
                }
                throw error;
            }
        } catch (error) {
            next(error);
        }
    };

    getShowcasePostPreviewImage = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const parsed = launchShowcaseShowcasePostIdParamSchema.safeParse(req.params);
            if (!parsed.success) {
                res.status(400).json({ success: false, message: "Invalid post id" });
                return;
            }

            const preview = await this.launchShowcaseEntriesService.loadPublicShowcasePostPreviewBuffer(
                parsed.data.postId
            );
            if (!preview) {
                res.status(404).json({ success: false, message: "Preview not found" });
                return;
            }

            res.setHeader("Content-Type", preview.contentType);
            res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
            res.status(200).send(preview.buffer);
        } catch (error) {
            next(error);
        }
    };

    getProductBySlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const params = launchShowcaseSlugParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid slug" });
                return;
            }

            const authReq = req as AuthenticatedRequest;
            const orgQuery = z
                .object({ organizationId: z.string().uuid().optional() })
                .safeParse(req.query);
            let organizationIds: string[] = [];
            const userId = authReq.user?.id;
            if (userId) {
                const queryOrgId =
                    orgQuery.success && orgQuery.data.organizationId
                        ? orgQuery.data.organizationId
                        : undefined;
                if (queryOrgId) {
                    await this.integrationConnectionService.assertOrganizationMember(userId, queryOrgId);
                    organizationIds = [queryOrgId];
                } else {
                    const entryOrgId =
                        await this.launchShowcaseEntriesService.findEntryOrganizationIdBySlug(
                            params.data.slug
                        );
                    if (entryOrgId) {
                        try {
                            await this.integrationConnectionService.assertOrganizationMember(
                                userId,
                                entryOrgId
                            );
                            organizationIds = [entryOrgId];
                        } catch (error) {
                            if (!(error instanceof OrganizationForbiddenError)) {
                                throw error;
                            }
                        }
                    }
                }
            }

            const page = await this.launchShowcaseEntriesService.getPublicProductPage(params.data.slug, {
                userId: authReq.user?.id ?? null,
                organizationIds,
                isPlatformAdmin: authReq.user?.isPlatformAdmin === true,
            });

            res.status(200).json({ success: true, data: page });
        } catch (error) {
            next(error);
        }
    };

    getProductByPreviewShareToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const params = launchShowcasePreviewShareTokenParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid preview token" });
                return;
            }
            const page = await this.launchShowcaseEntriesService.getPublicProductPageByShareToken(
                params.data.token
            );
            res.status(200).json({ success: true, data: page });
        } catch (error) {
            next(error);
        }
    };

    getEntryPreviewShare = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const status = await this.launchShowcaseEntriesService.getEntryPreviewShareStatus(
                orgParsed.data.organizationId,
                params.data.entryId
            );
            res.status(200).json({ success: true, data: status });
        } catch (error) {
            next(error);
        }
    };

    createOrRotateEntryPreviewShare = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const result = await this.launchShowcaseEntriesService.createOrRotateEntryPreviewShare(
                orgParsed.data.organizationId,
                params.data.entryId
            );
            res.status(200).json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    disableEntryPreviewShare = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const status = await this.launchShowcaseEntriesService.disableEntryPreviewShare(
                orgParsed.data.organizationId,
                params.data.entryId
            );
            res.status(200).json({ success: true, data: status });
        } catch (error) {
            next(error);
        }
    };

    getSlugAvailability = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const parsed = launchShowcaseSlugAvailabilityQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                res.status(400).json({
                    success: false,
                    message: parsed.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const result = await this.launchShowcaseEntriesService.getSlugAvailability(
                parsed.data.slug,
                parsed.data.excludeEntryId
            );
            res.status(200).json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    getWorkspaceEntitlements = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const parsed = organizationIdQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                parsed.data.organizationId
            );
            const entitlements = await this.launchShowcaseBillingService.getEntitlements(
                parsed.data.organizationId
            );
            res.status(200).json({ success: true, data: entitlements });
        } catch (error) {
            next(error);
        }
    };

    listWorkspaceEntries = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const parsed = organizationIdQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                parsed.data.organizationId
            );
            const rows = await this.launchShowcaseEntriesService.listWorkspaceEntries(parsed.data.organizationId);
            res.status(200).json({ success: true, data: rows });
        } catch (error) {
            next(error);
        }
    };

    deleteWorkspaceEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            await this.launchShowcaseEntriesService.deleteWorkspaceEntry(
                orgParsed.data.organizationId,
                params.data.entryId
            );
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    getSubmitGate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const entryId =
                typeof req.query.entryId === "string" && req.query.entryId.trim()
                    ? req.query.entryId.trim()
                    : undefined;
            const gate = await this.launchShowcaseEntriesService.getSubmitGate(
                authReq.user.id,
                orgParsed.data.organizationId,
                entryId
            );
            res.status(200).json({ success: true, data: gate });
        } catch (error) {
            next(error);
        }
    };

    upsertWorkspaceEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const parsed = launchShowcaseUpsertEntryBodySchema.safeParse(req.body);
            if (!parsed.success) {
                res.status(400).json({
                    success: false,
                    message: parsed.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const targetLaunchSku = parsed.data.targetLaunchSku ?? "standard";
            const entry = await this.launchShowcaseEntriesService.upsertWorkspaceEntry({
                organizationId: orgParsed.data.organizationId,
                userId: authReq.user.id,
                productProfileId: parsed.data.productProfileId,
                slug: parsed.data.slug,
                targetLaunchSku,
                integrationIds: parsed.data.integrationIds,
                postUrls: parsed.data.postUrls,
            });
            res.status(200).json({ success: true, data: entry });
        } catch (error) {
            next(error);
        }
    };

    queueWorkspaceEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const body = launchShowcaseQueueEntryBodySchema.safeParse(req.body ?? {});
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const entry = await this.launchShowcaseEntriesService.queueEntry({
                organizationId: orgParsed.data.organizationId,
                userId: authReq.user.id,
                entryId: params.data.entryId,
                launchSku: body.data.launchSku,
            });
            res.status(200).json({ success: true, data: entry });
        } catch (error) {
            next(error);
        }
    };

    previewOwnedPostForSubmit = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const body = launchShowcasePreviewOwnedPostBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const preview = await this.launchShowcaseEntriesService.previewOwnedPostForSubmit({
                organizationId: orgParsed.data.organizationId,
                integrationId: body.data.integrationId,
                postUrl: body.data.postUrl,
            });
            res.status(200).json({ success: true, data: preview });
        } catch (error) {
            next(error);
        }
    };

    importPostToWorkspaceEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const body = launchShowcaseImportPostBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const result = await this.launchShowcaseEntriesService.importPostToWorkspaceEntry({
                organizationId: orgParsed.data.organizationId,
                userId: authReq.user.id,
                entryId: params.data.entryId,
                integrationId: body.data.integrationId,
                postUrl: body.data.postUrl,
            });
            res.status(200).json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    deleteListedShowcasePost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryShowcasePostParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry or post id" });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            await this.launchShowcaseEntriesService.deleteListedShowcasePost(
                orgParsed.data.organizationId,
                params.data.entryId,
                params.data.showcasePostId
            );
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    listAdminQueue = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const rows = await this.launchShowcaseEntriesService.listAdminQueue();
            res.status(200).json({ success: true, data: rows });
        } catch (error) {
            next(error);
        }
    };

    reviewAdminEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const body = launchShowcaseAdminReviewBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            await this.launchShowcaseEntriesService.reviewEntry({
                entryId: params.data.entryId,
                status: body.data.status,
                reviewerUserId: authReq.user.id,
                rejectionReason: body.data.rejectionReason,
            });
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    followEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            await this.launchShowcaseCommunityService.followEntry({
                userId: authReq.user.id,
                entryId: params.data.entryId,
            });
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    unfollowEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            await this.launchShowcaseCommunityService.unfollowEntry({
                userId: authReq.user.id,
                entryId: params.data.entryId,
            });
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    listPostGroupNotes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const params = launchShowcasePostGroupIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid post group id" });
                return;
            }
            const notes = await this.launchShowcaseCommunityService.listNotesForPostGroup({
                postGroupId: params.data.postGroupId,
                viewerUserId: authReq.user?.id ?? null,
            });
            res.status(200).json({ success: true, data: notes });
        } catch (error) {
            next(error);
        }
    };

    createPostGroupNote = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcasePostGroupIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid post group id" });
                return;
            }
            const body = launchShowcaseCreateNoteBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            void orgParsed.data.organizationId;
            const note = await this.launchShowcaseCommunityService.createNote({
                userId: authReq.user.id,
                postGroupId: params.data.postGroupId,
                promptKey: body.data.promptKey,
                questionText: body.data.questionText,
                body: body.data.body,
                authorProductProfileId: body.data.authorProductProfileId,
            });
            res.status(201).json({ success: true, data: note });
        } catch (error) {
            next(error);
        }
    };

    getWorkspaceSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const parsed = organizationIdQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                parsed.data.organizationId
            );
            const summary = await this.launchShowcaseWorkspaceService.getWorkspaceSettings(
                parsed.data.organizationId
            );
            res.status(200).json({ success: true, data: summary });
        } catch (error) {
            next(error);
        }
    };

    updateWorkspaceSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const parsed = organizationIdQuerySchema.safeParse(req.query);
            if (!parsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                parsed.data.organizationId
            );
            const body = z
                .object({
                    defaultImportProductProfileId: z.string().uuid().nullable(),
                })
                .safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const summary = await this.launchShowcaseWorkspaceService.setDefaultImportProductProfile({
                organizationId: parsed.data.organizationId,
                productProfileId: body.data.defaultImportProductProfileId,
            });
            res.status(200).json({ success: true, data: summary });
        } catch (error) {
            next(error);
        }
    };

    getOwnerOverview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseSlugParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid slug" });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const overview = await this.launchShowcaseWorkspaceService.getOwnerOverview(
                orgParsed.data.organizationId,
                params.data.slug
            );
            res.status(200).json({ success: true, data: overview });
        } catch (error) {
            next(error);
        }
    };

    getCreatorTopPosts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const username = typeof req.params.username === "string" ? req.params.username.trim() : "";
            if (!username) {
                res.status(400).json({ success: false, message: "username is required" });
                return;
            }
            const rows = await this.launchShowcaseWorkspaceService.listCreatorTopPosts(username);
            res.status(200).json({ success: true, data: rows });
        } catch (error) {
            next(error);
        }
    };

    getCreatorHelpfulNotes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const username = typeof req.params.username === "string" ? req.params.username.trim() : "";
            if (!username) {
                res.status(400).json({ success: false, message: "username is required" });
                return;
            }
            const rows = await this.launchShowcaseWorkspaceService.listCreatorHelpfulNotes(username);
            res.status(200).json({ success: true, data: rows });
        } catch (error) {
            next(error);
        }
    };

    getPublicClaim = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const params = launchShowcaseClaimIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid claim id" });
                return;
            }
            const query = launchShowcaseClaimPublicQuerySchema.safeParse(req.query);
            if (!query.success) {
                res.status(400).json({
                    success: false,
                    message: query.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const page = await this.launchShowcaseClaimsService.getPublicClaimPage(
                params.data.claimId,
                query.data.token
            );
            res.status(200).json({ success: true, data: page });
        } catch (error) {
            next(error);
        }
    };

    listAdminClaims = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const rows = await this.launchShowcaseClaimsService.listAdminClaims();
            res.status(200).json({ success: true, data: rows });
        } catch (error) {
            next(error);
        }
    };

    createAdminClaim = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const body = launchShowcaseAdminCreateClaimBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const created = await this.launchShowcaseClaimsService.createAdminClaim(body.data);
            res.status(201).json({ success: true, data: created });
        } catch (error) {
            next(error);
        }
    };

    markAdminClaimSent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const params = launchShowcaseClaimIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid claim id" });
                return;
            }
            const row = await this.launchShowcaseClaimsService.markAdminClaimSent(params.data.claimId);
            res.status(200).json({ success: true, data: row });
        } catch (error) {
            next(error);
        }
    };

    rateNote = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseNoteIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid note id" });
                return;
            }
            const body = launchShowcaseRateNoteBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            await this.launchShowcaseCommunityService.rateNote({
                userId: authReq.user.id,
                noteId: params.data.noteId,
                rating: body.data.rating,
            });
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    listProductReviews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const params = launchShowcaseSlugParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid slug" });
                return;
            }
            const data = await this.launchShowcaseProductReviewsService.listForProductSlug({
                slug: params.data.slug,
                viewerUserId: authReq.user?.id ?? null,
            });
            res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    };

    upsertProductReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseSlugParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid slug" });
                return;
            }
            const body = launchShowcaseUpsertProductReviewBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const reviewText = body.data.body?.trim();
            const review = await this.launchShowcaseProductReviewsService.upsertReview({
                slug: params.data.slug,
                userId: authReq.user.id,
                rating: body.data.rating,
                body: reviewText && reviewText.length > 0 ? reviewText : null,
            });
            res.status(200).json({ success: true, data: review });
        } catch (error) {
            next(error);
        }
    };

    replyToProductReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductReviewIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid review id" });
                return;
            }
            const body = launchShowcaseProductReviewReplyBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const reply = await this.launchShowcaseProductReviewsService.upsertMakerReply({
                reviewId: params.data.reviewId,
                userId: authReq.user.id,
                body: body.data.body,
            });
            res.status(200).json({ success: true, data: reply });
        } catch (error) {
            next(error);
        }
    };

    reportProductReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductReviewIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid review id" });
                return;
            }
            const body = launchShowcaseProductReviewReportBodySchema.safeParse(req.body ?? {});
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const reasonText = body.data.reason?.trim();
            await this.launchShowcaseProductReviewsService.reportReview({
                reviewId: params.data.reviewId,
                userId: authReq.user.id,
                reason: reasonText && reasonText.length > 0 ? reasonText : null,
            });
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    listProductUpdates = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            const params = launchShowcaseSlugParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid slug" });
                return;
            }
            const query = launchShowcaseProductUpdatesListQuerySchema.safeParse(req.query);
            if (!query.success) {
                res.status(400).json({
                    success: false,
                    message: query.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const data = await this.launchShowcaseProductUpdatesService.listForProductSlug({
                slug: params.data.slug,
                viewerUserId: authReq.user?.id ?? null,
                limit: query.data.limit,
                offset: query.data.offset,
            });
            res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    };

    createProductUpdate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseEntryIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid entry id" });
                return;
            }
            const orgParsed = organizationIdQuerySchema.safeParse(req.query);
            if (!orgParsed.success) {
                return next(new UserValidationError("organizationId is required"));
            }
            await this.integrationConnectionService.assertOrganizationMember(
                authReq.user.id,
                orgParsed.data.organizationId
            );
            const body = launchShowcaseCreateProductUpdateBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const titleText = body.data.title?.trim();
            const update = await this.launchShowcaseProductUpdatesService.createUpdate({
                entryId: params.data.entryId,
                organizationId: orgParsed.data.organizationId,
                userId: authReq.user.id,
                title: titleText && titleText.length > 0 ? titleText : null,
                body: body.data.body,
                captureMetricsSnapshot: body.data.captureMetricsSnapshot,
            });
            res.status(201).json({ success: true, data: update });
        } catch (error) {
            next(error);
        }
    };

    patchProductUpdate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid update id" });
                return;
            }
            const body = launchShowcasePatchProductUpdateBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const update = await this.launchShowcaseProductUpdatesService.patchUpdate({
                updateId: params.data.updateId,
                userId: authReq.user.id,
                title: body.data.title,
                body: body.data.body,
            });
            res.status(200).json({ success: true, data: update });
        } catch (error) {
            next(error);
        }
    };

    deleteProductUpdate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid update id" });
                return;
            }
            await this.launchShowcaseProductUpdatesService.deleteUpdate({
                updateId: params.data.updateId,
                userId: authReq.user.id,
            });
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    likeProductUpdate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid update id" });
                return;
            }
            const data = await this.launchShowcaseProductUpdatesService.likeUpdate({
                updateId: params.data.updateId,
                userId: authReq.user.id,
            });
            res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    };

    unlikeProductUpdate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid update id" });
                return;
            }
            const data = await this.launchShowcaseProductUpdatesService.unlikeUpdate({
                updateId: params.data.updateId,
                userId: authReq.user.id,
            });
            res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    };

    createProductUpdateComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid update id" });
                return;
            }
            const body = launchShowcaseProductUpdateCommentBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const comment = await this.launchShowcaseProductUpdatesService.createComment({
                updateId: params.data.updateId,
                userId: authReq.user.id,
                body: body.data.body,
            });
            res.status(201).json({ success: true, data: comment });
        } catch (error) {
            next(error);
        }
    };

    createProductUpdateCommentReply = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateCommentIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid comment id" });
                return;
            }
            const body = launchShowcaseProductUpdateCommentBodySchema.safeParse(req.body);
            if (!body.success) {
                res.status(400).json({
                    success: false,
                    message: body.error.issues.map((i) => i.message).join(" "),
                });
                return;
            }
            const comment = await this.launchShowcaseProductUpdatesService.createReply({
                commentId: params.data.commentId,
                userId: authReq.user.id,
                body: body.data.body,
            });
            res.status(201).json({ success: true, data: comment });
        } catch (error) {
            next(error);
        }
    };

    deleteProductUpdateComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateCommentIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid comment id" });
                return;
            }
            await this.launchShowcaseProductUpdatesService.deleteComment({
                commentId: params.data.commentId,
                userId: authReq.user.id,
            });
            res.status(200).json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    likeProductUpdateComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateCommentIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid comment id" });
                return;
            }
            const data = await this.launchShowcaseProductUpdatesService.likeComment({
                commentId: params.data.commentId,
                userId: authReq.user.id,
            });
            res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    };

    unlikeProductUpdateComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authReq = req as AuthenticatedRequest;
            if (!authReq.user?.id) return next(new UserAuthorizationError("Not authenticated"));
            const params = launchShowcaseProductUpdateCommentIdParamSchema.safeParse(req.params);
            if (!params.success) {
                res.status(400).json({ success: false, message: "Invalid comment id" });
                return;
            }
            const data = await this.launchShowcaseProductUpdatesService.unlikeComment({
                commentId: params.data.commentId,
                userId: authReq.user.id,
            });
            res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    };
}