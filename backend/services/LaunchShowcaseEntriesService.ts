import type { AutoLaunchRepository } from "../repositories/AutoLaunchRepository";
import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { LaunchShowcaseIngestService } from "./LaunchShowcaseIngestService";
import type { LaunchShowcaseBillingService } from "./LaunchShowcaseBillingService";
import type {
    LaunchShowcaseCommunityService,
    LaunchShowcaseNotePublicDto,
} from "./LaunchShowcaseCommunityService";
import type {
    LaunchShowcaseAdminSubmissionKind,
    LaunchShowcaseEntryRow,
    LaunchShowcasePostGroupRow,
    LaunchShowcasePostRow,
    LaunchShowcaseProductProfileJoin,
    LaunchShowcaseQualifyingNoteEvidence,
    LaunchShowcaseQualifyingRatingEvidence,
    LaunchShowcaseMediaKind,
    LaunchShowcasePlatform,
    LaunchShowcaseSku,
} from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import { DatabaseError } from "../errors/InfraError";
import { config } from "../config/GlobalConfig";
import {
    buildLaunchShowcasePreviewSharePublicUrl,
    generateLaunchShowcaseClaimRawToken,
    hashLaunchShowcaseClaimToken,
    LAUNCH_SHOWCASE_PREVIEW_SHARE_PATH_PREFIX,
} from "../utils/launchShowcase/launchShowcaseAccessTokens";
import { hashProgrammaticTokenCandidates } from "../utils/auth/tokenHash";
import { rollingWeekStartIso } from "../utils/launchShowcase/launchShowcaseLimits";
import {
    buildLaunchShowcasePublicConnectedChannels,
    buildLaunchShowcasePublicProductProfileFields,
} from "../utils/launchShowcase/launchShowcasePublicListing";
import {
    type LaunchShowcasePublicProductPostDto,
    toLaunchShowcasePublicProductPostDto,
} from "../utils/launchShowcase/launchShowcasePublicPostDto";
import type { IntegrationService } from "./IntegrationService";
import type { LaunchShowcaseListingReviewNotificationService } from "./LaunchShowcaseListingReviewNotificationService";
import { storageR2Repository } from "../repositories/index";

const LAUNCH_SHOWCASE_REJECTION_REASON_MIN_LENGTH = 10;

export type LaunchShowcaseAdminQueueSubmitGateDto = Pick<
    LaunchShowcaseSubmitGateDto,
    "noteSatisfied" | "ratingSatisfied" | "gateCreditedForResubmit" | "noteRequiredAfter" | "waived"
>;

export type LaunchShowcaseAdminQueueGateEvidenceDto = {
    note: LaunchShowcaseQualifyingNoteEvidence | null;
    rating: LaunchShowcaseQualifyingRatingEvidence | null;
};

export type LaunchShowcaseAdminQueueRowDto = {
    id: string;
    slug: string;
    status: LaunchShowcaseEntryRow["status"];
    launchSku: LaunchShowcaseSku;
    organizationId: string;
    organizationName: string;
    productProfileId: string;
    productName: string | null;
    tagline: string | null;
    websiteUrl: string | null;
    updatedAt?: string;
    submitterUserId: string;
    submitterEmail: string | null;
    submitterDisplayName: string | null;
    reviewQueuedAt: string | null;
    submissionKind: LaunchShowcaseAdminSubmissionKind;
    submitGate: LaunchShowcaseAdminQueueSubmitGateDto;
    gateEvidence: LaunchShowcaseAdminQueueGateEvidenceDto | null;
};

export type LaunchShowcaseProductPageDto = {
    slug: string;
    status: LaunchShowcaseEntryRow["status"];
    launchSku: LaunchShowcaseSku;
    approvedAt: string | null;
    websiteFollow: boolean;
    isOwnerPreview: boolean;
    isSharePreview: boolean;
    profile: ReturnType<typeof buildLaunchShowcasePublicProductProfileFields>;
    connectedChannels: ReturnType<typeof buildLaunchShowcasePublicConnectedChannels>;
    entryId: string;
    listingOrganizationId: string;
    viewerIsOwner: boolean;
    viewerIsFollowing: boolean;
    postGroups: Array<{
        id: string;
        onChart: boolean;
        publishedAt: string;
        posts: LaunchShowcasePublicProductPostDto[];
        communityNotes: LaunchShowcaseNotePublicDto[];
    }>;
};

export type { LaunchShowcasePublicProductPostDto } from "../utils/launchShowcase/launchShowcasePublicPostDto";

export type LaunchShowcaseWorkspaceEntryDto = {
    id: string;
    slug: string;
    status: LaunchShowcaseEntryRow["status"];
    /** Entitled tier on the listing (checkout / grant). */
    launchSku: LaunchShowcaseSku;
    /** Maker-selected launch plan. */
    targetLaunchSku: LaunchShowcaseSku;
    productProfileId: string;
    productName: string | null;
    approvedAt: string | null;
    /** Persisted submit-wizard lead post URL (survives billing checkout). */
    draftLeadPostUrl: string | null;
    draftIntegrationId: string | null;
    /** Present when `status` is `rejected` — admin review feedback for the submitter. */
    lastRejectionReason?: string | null;
    /** New post groups on the chart for this listing in the rolling week. */
    weeklyNewListingsUsed: number;
    /** Per-listing cap from launch SKU; `null` when workspace has unlimited chart listing. */
    weeklyNewListingsLimit: number | null;
};

type LaunchShowcaseWorkspaceEntryBaseDto = Omit<
    LaunchShowcaseWorkspaceEntryDto,
    "weeklyNewListingsUsed" | "weeklyNewListingsLimit"
>;

function toWorkspaceEntryDto(
    entry: LaunchShowcaseEntryRow,
    profile: { name?: string | null } | null
): LaunchShowcaseWorkspaceEntryBaseDto {
    return {
        id: entry.id,
        slug: entry.slug,
        status: entry.status,
        launchSku: entry.launch_sku,
        targetLaunchSku: entry.target_launch_sku ?? entry.launch_sku,
        productProfileId: entry.product_profile_id,
        productName: profile?.name ?? null,
        approvedAt: entry.approved_at,
        draftLeadPostUrl: entry.draft_lead_post_url?.trim() || null,
        draftIntegrationId: entry.draft_integration_id ?? null,
        ...(entry.status === "rejected"
            ? {
                  lastRejectionReason: entry.last_rejection_reason?.trim() || null,
              }
            : {}),
    };
}

export type LaunchShowcaseImportPostResultDto = {
    showcasePostId: string;
    postGroupId: string;
};

export type LaunchShowcaseOwnedPostPreviewDto = {
    platform: LaunchShowcasePlatform;
    title: string | null;
    caption: string;
    postUrl: string;
    mediaKind: LaunchShowcaseMediaKind;
    previewImageUrl: string | null;
    /** Ephemeral platform CDN URL for owner-session proxied thumbnail when R2 preview is not stored yet. */
    previewImageSourceUrl: string | null;
};

export type LaunchShowcaseSubmitGateDto = {
    followSatisfied: boolean;
    noteSatisfied: boolean;
    ratingSatisfied: boolean;
    waived: boolean;
    canQueue: boolean;
    /** Latest review_queued_at for this user in the workspace, or null when every launch is still a first submit. */
    noteRequiredAfter: string | null;
    /** Prior queue on this listing after admin reject — community gate already satisfied for resubmit. */
    gateCreditedForResubmit: boolean;
};

export type LaunchShowcaseEntryPreviewShareStatusDto = {
    enabled: boolean;
    /** Web-relative preview route prefix when enabled; full URL needs token from create/rotate. */
    previewPath: string | null;
};

export type LaunchShowcaseEntryPreviewShareRotateResultDto = LaunchShowcaseEntryPreviewShareStatusDto & {
    token: string;
    rotatedAt: string;
};

function previewShareSecret(): string {
    return (config.auth as { securitySecret?: string }).securitySecret?.trim() ?? "";
}

function rethrowPreviewShareSchemaError(error: unknown): never {
    if (error instanceof DatabaseError) {
        const cause = error.metadata?.cause as { message?: string } | undefined;
        const detail = String(cause?.message ?? error.message);
        if (/preview_share/i.test(detail) || /schema cache/i.test(detail)) {
            throw new AppError(
                "Share preview requires an updated database. Apply the latest Supabase migrations (launch_showcase preview_share columns).",
                503,
                { errorCode: "PREVIEW_SHARE_SCHEMA_OUTDATED" }
            );
        }
    }
    throw error;
}

function resolveWebsiteFollow(entry: LaunchShowcaseEntryRow): boolean {
    if (entry.status !== "approved") return false;
    if (entry.dofollow_override === "follow") return true;
    return false;
}

function resolveAdminSubmissionKind(
    entry: LaunchShowcaseEntryRow,
    noteRequiredAfter: string | null
): LaunchShowcaseAdminSubmissionKind {
    if (entry.last_rejected_at) {
        return "resubmit_after_reject";
    }
    if (noteRequiredAfter) {
        return "additional_listing";
    }
    return "first_listing";
}

export class LaunchShowcaseEntriesService {
    constructor(
        private readonly launchShowcaseRepository: LaunchShowcaseRepository,
        private readonly autoLaunchRepository: AutoLaunchRepository,
        private readonly launchShowcaseIngestService: Pick<
            LaunchShowcaseIngestService,
            "importNativePost" | "listOwnedPostsForIntegration" | "previewOwnedPost"
        >,
        private readonly launchShowcaseBillingService: Pick<
            LaunchShowcaseBillingService,
            | "resolvePaidLaunchSkuForQueue"
            | "assertCanUseFreeLaunchSku"
            | "entitledLaunchSkuForWorkspaceUpsert"
            | "resolveWeeklyNewPostGroupLimitForEntry"
        >,
        private readonly launchShowcaseCommunityService: Pick<
            LaunchShowcaseCommunityService,
            "listNotesForPostGroups"
        >,
        private readonly integrationService: Pick<IntegrationService, "listPublicSummaryByIds">,
        private readonly launchShowcaseListingReviewNotificationService: Pick<
            LaunchShowcaseListingReviewNotificationService,
            "notifyApproved" | "notifyRejected"
        >
    ) {}

    private async toWorkspaceEntryDtoWithWeeklyStats(
        organizationId: string,
        entry: LaunchShowcaseEntryRow,
        profile: { name?: string | null } | null
    ): Promise<LaunchShowcaseWorkspaceEntryDto> {
        const sinceIso = rollingWeekStartIso();
        const [weeklyNewListingsLimit, weeklyNewListingsUsed] = await Promise.all([
            this.launchShowcaseBillingService.resolveWeeklyNewPostGroupLimitForEntry({
                organizationId,
                entry,
            }),
            this.launchShowcaseRepository.countPostGroupsCreatedSince(entry.id, sinceIso),
        ]);
        return {
            ...toWorkspaceEntryDto(entry, profile),
            weeklyNewListingsUsed,
            weeklyNewListingsLimit,
        };
    }

    private async listPublicConnectedChannelsForProfile(
        organizationId: string,
        integrationIds: string[]
    ): Promise<ReturnType<typeof buildLaunchShowcasePublicConnectedChannels>> {
        if (integrationIds.length === 0) return [];
        const rows = await this.integrationService.listPublicSummaryByIds(organizationId, integrationIds);
        const order = new Map(integrationIds.map((id, index) => [id, index]));
        const sorted = [...rows].sort(
            (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
        );
        return buildLaunchShowcasePublicConnectedChannels(sorted);
    }

    async getSlugAvailability(slug: string, excludeEntryId?: string): Promise<{ available: boolean }> {
        const taken = await this.launchShowcaseRepository.isSlugTaken(slug, excludeEntryId);
        return { available: !taken };
    }

    async listWorkspaceEntries(organizationId: string): Promise<LaunchShowcaseWorkspaceEntryDto[]> {
        const rows = await this.launchShowcaseRepository.listEntriesForOrganization(organizationId);
        await Promise.all(
            rows.map((row) => this.launchShowcaseRepository.deleteEmptyPostGroupsForEntry(row.id))
        );
        const out: LaunchShowcaseWorkspaceEntryDto[] = [];
        for (const row of rows) {
            const profile = await this.launchShowcaseRepository.getProductProfileForEntry(row.product_profile_id);
            out.push(await this.toWorkspaceEntryDtoWithWeeklyStats(organizationId, row, profile));
        }
        return out;
    }

    async deleteWorkspaceEntry(organizationId: string, entryId: string): Promise<void> {
        const entry = await this.requireEntryInOrganization(entryId, organizationId);
        if (entry.status === "approved") {
            throw new AppError(
                "Published listings cannot be deleted. Unpublish the listing first, or contact support.",
                400
            );
        }
        await this.launchShowcaseRepository.deleteEntry(entryId);
    }

    async getSubmitGate(userId: string, organizationId: string, entryId?: string): Promise<LaunchShowcaseSubmitGateDto> {
        let waived = false;
        let gateCreditedForResubmit = false;
        let excludeEntryId: string | undefined;
        if (entryId) {
            const entry = await this.launchShowcaseRepository.findEntryById(entryId);
            if (entry?.organization_id === organizationId) {
                waived = entry.submit_gate_waived;
                excludeEntryId = entryId;
                if (entry.review_queued_at && entry.status === "rejected") {
                    gateCreditedForResubmit = true;
                }
            }
        }
        const noteRequiredAfter = await this.launchShowcaseRepository.getLatestReviewQueuedAtForUser(
            organizationId,
            userId,
            excludeEntryId
        );
        if (gateCreditedForResubmit) {
            return {
                followSatisfied: true,
                noteSatisfied: true,
                ratingSatisfied: true,
                waived,
                canQueue: true,
                noteRequiredAfter,
                gateCreditedForResubmit: true,
            };
        }
        const qualifyingNoteOutside =
            await this.launchShowcaseRepository.userHasQualifyingNoteOutsideOrganizationSince(
                userId,
                organizationId,
                noteRequiredAfter
            );
        const qualifyingNoteOnOwnEntry =
            entryId != null &&
            (await this.launchShowcaseRepository.userHasQualifyingNoteOnEntrySince(
                userId,
                entryId,
                noteRequiredAfter
            ));
        const qualifyingNoteExists = qualifyingNoteOutside || qualifyingNoteOnOwnEntry;
        const qualifyingRatingExists =
            await this.launchShowcaseRepository.userHasQualifyingRatingOutsideOrganizationSince(
                userId,
                organizationId,
                noteRequiredAfter
            );
        const noteSatisfied = waived || qualifyingNoteExists;
        const ratingSatisfied = waived || qualifyingRatingExists;
        const canQueue = waived || (qualifyingNoteExists && qualifyingRatingExists);
        return {
            followSatisfied: true,
            noteSatisfied,
            ratingSatisfied,
            waived,
            canQueue,
            noteRequiredAfter,
            gateCreditedForResubmit: false,
        };
    }

    /** Workspace that owns a chart listing slug, for owner preview auth resolution. */
    async findEntryOrganizationIdBySlug(slug: string): Promise<string | null> {
        const entry = await this.launchShowcaseRepository.findEntryBySlug(slug);
        return entry?.organization_id ?? null;
    }

    async getPublicProductPage(
        slug: string,
        viewer: { userId: string | null; organizationIds: string[]; isPlatformAdmin?: boolean }
    ): Promise<LaunchShowcaseProductPageDto> {
        const entry = await this.launchShowcaseRepository.findEntryBySlug(slug);
        if (!entry) {
            throw new AppError("Product not found", 404);
        }

        const isOrgMember = viewer.organizationIds.includes(entry.organization_id);
        const isPublic = entry.status === "approved";
        const isPlatformAdmin = viewer.isPlatformAdmin === true;
        if (!isPublic && !isOrgMember && !isPlatformAdmin) {
            throw new AppError("Product not found", 404);
        }

        return this.buildProductPageDtoFromEntry(entry, {
            isOwnerPreview: !isPublic && (isOrgMember || isPlatformAdmin),
            isSharePreview: false,
            viewerUserId: viewer.userId,
            viewerOrganizationIds: viewer.organizationIds,
        });
    }

    async getPublicProductPageByShareToken(rawToken: string): Promise<LaunchShowcaseProductPageDto> {
        const secret = previewShareSecret();
        if (!secret) {
            throw new AppError("Product not found", 404);
        }
        const tokenHashes = hashProgrammaticTokenCandidates(rawToken, secret);
        const entry = await this.launchShowcaseRepository.findEntryByPreviewShareTokenHashes(tokenHashes);
        if (!entry || entry.status === "unpublished") {
            throw new AppError("Product not found", 404);
        }
        return this.buildProductPageDtoFromEntry(entry, {
            isOwnerPreview: false,
            isSharePreview: true,
            viewerUserId: null,
            viewerOrganizationIds: [],
        });
    }

    async getEntryPreviewShareStatus(
        organizationId: string,
        entryId: string
    ): Promise<LaunchShowcaseEntryPreviewShareStatusDto> {
        try {
            const entry = await this.requireEntryInOrganization(entryId, organizationId);
            const settings = await this.launchShowcaseRepository.getEntryPreviewShareSettings(entry.id);
            const enabled = settings?.preview_share_enabled === true;
            return {
                enabled,
                previewPath: enabled ? LAUNCH_SHOWCASE_PREVIEW_SHARE_PATH_PREFIX : null,
            };
        } catch (error) {
            rethrowPreviewShareSchemaError(error);
        }
    }

    /**
     * Create or rotate an opaque share-preview link. v1 has no subscription guard
     * (listing feedback is core to launch); align with post preview entitlements later if needed.
     */
    async createOrRotateEntryPreviewShare(
        organizationId: string,
        entryId: string
    ): Promise<LaunchShowcaseEntryPreviewShareRotateResultDto> {
        const secret = previewShareSecret();
        if (!secret) {
            throw new AppError(
                "Preview links are not configured. Set SECURITY_SECRET in the API environment.",
                503,
                { errorCode: "PREVIEW_SHARE_NOT_CONFIGURED" }
            );
        }
        try {
            const entry = await this.requireEntryInOrganization(entryId, organizationId);
            if (entry.status === "unpublished") {
                throw new AppError("This listing cannot be shared while unpublished", 400);
            }
            const rawToken = generateLaunchShowcaseClaimRawToken();
            const tokenHash = hashLaunchShowcaseClaimToken(rawToken, secret);
            const settings = await this.launchShowcaseRepository.setEntryPreviewShareToken(entry.id, tokenHash);
            const previewPath = buildLaunchShowcasePreviewSharePublicUrl(rawToken);
            return {
                enabled: true,
                previewPath,
                token: rawToken,
                rotatedAt: settings.preview_share_rotated_at ?? new Date().toISOString(),
            };
        } catch (error) {
            if (error instanceof AppError) throw error;
            rethrowPreviewShareSchemaError(error);
        }
    }

    async disableEntryPreviewShare(
        organizationId: string,
        entryId: string
    ): Promise<LaunchShowcaseEntryPreviewShareStatusDto> {
        try {
            await this.requireEntryInOrganization(entryId, organizationId);
            await this.launchShowcaseRepository.disableEntryPreviewShare(entryId);
            return { enabled: false, previewPath: null };
        } catch (error) {
            if (error instanceof AppError) throw error;
            rethrowPreviewShareSchemaError(error);
        }
    }

    private async requireEntryInOrganization(
        entryId: string,
        organizationId: string
    ): Promise<LaunchShowcaseEntryRow> {
        const entry = await this.launchShowcaseRepository.findEntryById(entryId);
        if (!entry || entry.organization_id !== organizationId) {
            throw new AppError("Listing not found", 404);
        }
        return entry;
    }

    private async buildProductPageDtoFromEntry(
        entry: LaunchShowcaseEntryRow,
        previewFlags: {
            isOwnerPreview: boolean;
            isSharePreview: boolean;
            viewerUserId: string | null;
            viewerOrganizationIds: string[];
        }
    ): Promise<LaunchShowcaseProductPageDto> {
        const profile = await this.launchShowcaseRepository.getProductProfileForEntry(entry.product_profile_id);
        if (!profile) {
            throw new AppError("Product not found", 404);
        }

        const integrationIds = await this.launchShowcaseRepository.listProfileIntegrationIds(entry.product_profile_id);
        const groups = await this.launchShowcaseRepository.listPostGroupsForEntry(entry.id);
        const posts = await this.launchShowcaseRepository.listPostsForPostGroups(groups.map((g) => g.id));
        const postsByGroup = new Map<string, LaunchShowcasePostRow[]>();
        for (const post of posts) {
            const list = postsByGroup.get(post.post_group_id) ?? [];
            list.push(post);
            postsByGroup.set(post.post_group_id, list);
        }

        const groupIds = groups.map((g) => g.id);
        let notesByGroup = new Map<string, LaunchShowcaseNotePublicDto[]>();
        if (entry.status === "approved" && groupIds.length > 0) {
            notesByGroup = await this.launchShowcaseCommunityService.listNotesForPostGroups({
                postGroupIds: groupIds,
                viewerUserId: previewFlags.viewerUserId,
            });
        }

        const viewerIsOwner = previewFlags.viewerOrganizationIds.includes(entry.organization_id);
        let viewerIsFollowing = false;
        if (previewFlags.viewerUserId) {
            const followedIds = await this.launchShowcaseRepository.listFollowedEntryIds(
                previewFlags.viewerUserId,
                [entry.id]
            );
            viewerIsFollowing = followedIds.has(entry.id);
        }

        return {
            slug: entry.slug,
            status: entry.status,
            launchSku: entry.launch_sku,
            approvedAt: entry.approved_at,
            websiteFollow: resolveWebsiteFollow(entry),
            isOwnerPreview: previewFlags.isOwnerPreview,
            isSharePreview: previewFlags.isSharePreview,
            entryId: entry.id,
            listingOrganizationId: entry.organization_id,
            viewerIsOwner,
            viewerIsFollowing,
            profile: buildLaunchShowcasePublicProductProfileFields(profile),
            connectedChannels: await this.listPublicConnectedChannelsForProfile(
                entry.organization_id,
                integrationIds
            ),
            postGroups: groups.map((g: LaunchShowcasePostGroupRow) => ({
                id: g.id,
                onChart: g.on_chart,
                publishedAt: g.published_at,
                posts: (postsByGroup.get(g.id) ?? []).map(toLaunchShowcasePublicProductPostDto),
                communityNotes: notesByGroup.get(g.id) ?? [],
            })),
        };
    }

    async upsertWorkspaceEntry(params: {
        organizationId: string;
        userId: string;
        productProfileId: string;
        slug: string;
        targetLaunchSku: LaunchShowcaseSku;
        integrationIds: string[];
        postUrls: string[];
    }): Promise<LaunchShowcaseWorkspaceEntryDto> {
        const profile = await this.autoLaunchRepository.findProfileById(params.productProfileId);
        if (!profile || profile.organization_id !== params.organizationId) {
            throw new AppError("Business profile not found", 404);
        }
        if (profile.profile_kind === "directory_variant") {
            throw new AppError("Directory variants cannot be listed on the chart", 400);
        }

        const slugTaken = await this.launchShowcaseRepository.isSlugTaken(params.slug);
        const existingForProfile = (await this.launchShowcaseRepository.listEntriesForOrganization(params.organizationId)).find(
            (e) => e.product_profile_id === params.productProfileId
        );

        if (slugTaken && existingForProfile?.slug !== params.slug) {
            throw new AppError("This listing slug is already taken", 409);
        }

        const launchSku = this.launchShowcaseBillingService.entitledLaunchSkuForWorkspaceUpsert(
            existingForProfile?.launch_sku
        );

        const draftLeadPostUrl = params.postUrls[0]?.trim() || null;
        const draftIntegrationId = params.integrationIds[0]?.trim() || null;

        let entry: LaunchShowcaseEntryRow;
        if (existingForProfile) {
            if (!["draft", "rejected", "queued"].includes(existingForProfile.status)) {
                throw new AppError("This listing cannot be edited in its current state", 400);
            }
            entry = await this.launchShowcaseRepository.upsertEntry({
                id: existingForProfile.id,
                organizationId: params.organizationId,
                productProfileId: params.productProfileId,
                slug: params.slug,
                launchSku,
                targetLaunchSku: params.targetLaunchSku,
                createdByUserId: params.userId,
                updateSubmitDraft: true,
                draftLeadPostUrl,
                draftIntegrationId,
            });
        } else if (slugTaken) {
            throw new AppError("This listing slug is already taken", 409);
        } else {
            entry = await this.launchShowcaseRepository.upsertEntry({
                organizationId: params.organizationId,
                productProfileId: params.productProfileId,
                slug: params.slug,
                launchSku,
                targetLaunchSku: params.targetLaunchSku,
                createdByUserId: params.userId,
                updateSubmitDraft: true,
                draftLeadPostUrl,
                draftIntegrationId,
            });
        }

        await this.launchShowcaseRepository.replaceProfileIntegrations(
            params.productProfileId,
            params.integrationIds,
            params.userId
        );

        const integrationId = params.integrationIds[0];
        if (integrationId && params.postUrls.length > 0) {
            for (const postUrl of params.postUrls) {
                await this.launchShowcaseIngestService.importNativePost({
                    organizationId: params.organizationId,
                    entryId: entry.id,
                    integrationId,
                    postUrl,
                    createdByUserId: params.userId,
                });
            }
        }

        return this.toWorkspaceEntryDtoWithWeeklyStats(params.organizationId, entry, profile);
    }

    async previewOwnedPostForSubmit(params: {
        organizationId: string;
        integrationId: string;
        postUrl: string;
    }): Promise<LaunchShowcaseOwnedPostPreviewDto> {
        return this.launchShowcaseIngestService.previewOwnedPost({
            organizationId: params.organizationId,
            integrationId: params.integrationId,
            postUrl: params.postUrl,
        });
    }

    async importPostToWorkspaceEntry(params: {
        organizationId: string;
        userId: string;
        entryId: string;
        integrationId: string;
        postUrl: string;
    }): Promise<LaunchShowcaseImportPostResultDto> {
        const entry = await this.launchShowcaseRepository.findEntryById(params.entryId);
        if (!entry || entry.organization_id !== params.organizationId) {
            throw new AppError("Listing not found", 404);
        }
        if (!["draft", "queued", "rejected", "approved"].includes(entry.status)) {
            throw new AppError("This listing cannot accept new posts in its current state", 400);
        }
        return this.launchShowcaseIngestService.importNativePost({
            organizationId: params.organizationId,
            entryId: entry.id,
            integrationId: params.integrationId,
            postUrl: params.postUrl,
            createdByUserId: params.userId,
        });
    }

    async queueEntry(params: {
        organizationId: string;
        userId: string;
        entryId: string;
        launchSku?: LaunchShowcaseSku;
    }): Promise<LaunchShowcaseWorkspaceEntryDto> {
        const entry = await this.launchShowcaseRepository.findEntryById(params.entryId);
        if (!entry || entry.organization_id !== params.organizationId) {
            throw new AppError("Listing not found", 404);
        }
        if (!["draft", "rejected"].includes(entry.status)) {
            throw new AppError("Only draft listings can enter the review queue", 400);
        }

        const gate = await this.getSubmitGate(params.userId, params.organizationId, entry.id);
        if (!gate.canQueue) {
            throw new AppError(
                "Post a community note and rate someone else’s community note on a published chart post before queueing",
                400
            );
        }

        const requestedSku =
            params.launchSku ?? entry.target_launch_sku ?? entry.launch_sku;
        const launchSku = await this.launchShowcaseBillingService.resolvePaidLaunchSkuForQueue({
            organizationId: params.organizationId,
            entry,
            requestedSku,
        });
        const updated = await this.launchShowcaseRepository.setEntryStatus(entry.id, "queued");
        if (launchSku !== entry.launch_sku || launchSku !== entry.target_launch_sku) {
            await this.launchShowcaseRepository.upsertEntry({
                id: entry.id,
                organizationId: params.organizationId,
                productProfileId: entry.product_profile_id,
                slug: entry.slug,
                launchSku,
                targetLaunchSku: launchSku,
                createdByUserId: entry.created_by_user_id,
            });
        }

        const profile = await this.launchShowcaseRepository.getProductProfileForEntry(updated.product_profile_id);
        const queuedEntry: LaunchShowcaseEntryRow = {
            ...updated,
            launch_sku: launchSku,
            target_launch_sku: launchSku,
        };
        const dto = await this.toWorkspaceEntryDtoWithWeeklyStats(
            params.organizationId,
            queuedEntry,
            profile
        );
        return { ...dto, status: "queued" };
    }

    private async resolveAdminQueueSubmitGate(
        entry: LaunchShowcaseEntryRow,
        submitterUserId: string
    ): Promise<LaunchShowcaseAdminQueueSubmitGateDto> {
        const waived = entry.submit_gate_waived;
        const noteRequiredAfter = await this.launchShowcaseRepository.getLatestReviewQueuedAtForUser(
            entry.organization_id,
            submitterUserId,
            entry.id
        );
        const gateCreditedForResubmit = Boolean(entry.last_rejected_at);
        if (waived || gateCreditedForResubmit) {
            return {
                noteSatisfied: true,
                ratingSatisfied: true,
                waived,
                gateCreditedForResubmit,
                noteRequiredAfter,
            };
        }
        const gate = await this.getSubmitGate(submitterUserId, entry.organization_id, entry.id);
        return {
            noteSatisfied: gate.noteSatisfied,
            ratingSatisfied: gate.ratingSatisfied,
            waived: gate.waived,
            gateCreditedForResubmit: gate.gateCreditedForResubmit,
            noteRequiredAfter: gate.noteRequiredAfter,
        };
    }

    private async resolveAdminQueueGateEvidence(
        organizationId: string,
        submitterUserId: string,
        entryId: string,
        submitGate: LaunchShowcaseAdminQueueSubmitGateDto
    ): Promise<LaunchShowcaseAdminQueueGateEvidenceDto | null> {
        if (!submitterUserId || submitGate.waived || submitGate.gateCreditedForResubmit) {
            return null;
        }
        const sinceIso = submitGate.noteRequiredAfter;
        const [noteOutside, noteOnOwnEntry, rating] = await Promise.all([
            this.launchShowcaseRepository.findLatestQualifyingNoteOutsideOrganizationSince(
                submitterUserId,
                organizationId,
                sinceIso
            ),
            this.launchShowcaseRepository.findLatestQualifyingNoteOnEntrySince(
                submitterUserId,
                entryId,
                sinceIso
            ),
            this.launchShowcaseRepository.findLatestQualifyingRatingOutsideOrganizationSince(
                submitterUserId,
                organizationId,
                sinceIso
            ),
        ]);
        const note = this.pickLatestQualifyingNoteEvidence(noteOutside, noteOnOwnEntry);
        if (!note && !rating) {
            return null;
        }
        return { note, rating };
    }

    private pickLatestQualifyingNoteEvidence(
        outside: LaunchShowcaseQualifyingNoteEvidence | null,
        onOwnEntry: LaunchShowcaseQualifyingNoteEvidence | null
    ): LaunchShowcaseQualifyingNoteEvidence | null {
        if (!outside) return onOwnEntry;
        if (!onOwnEntry) return outside;
        return outside.createdAt >= onOwnEntry.createdAt ? outside : onOwnEntry;
    }

    async listAdminQueue(): Promise<LaunchShowcaseAdminQueueRowDto[]> {
        const rows = await this.launchShowcaseRepository.listEntriesForAdminReview(["queued"]);
        const [organizationNames, submitterContacts] = await Promise.all([
            this.launchShowcaseRepository.listOrganizationNamesByIds(
                rows.map((row) => row.organization_id)
            ),
            this.launchShowcaseRepository.listSubmitterContactsByUserIds(
                rows
                    .map((row) => row.created_by_user_id)
                    .filter((userId): userId is string => Boolean(userId))
            ),
        ]);

        const out: LaunchShowcaseAdminQueueRowDto[] = [];
        for (const row of rows) {
            const submitterUserId = row.created_by_user_id ?? "";
            const submitGate = submitterUserId
                ? await this.resolveAdminQueueSubmitGate(row, submitterUserId)
                : {
                      noteSatisfied: false,
                      ratingSatisfied: false,
                      waived: row.submit_gate_waived,
                      gateCreditedForResubmit: Boolean(row.last_rejected_at),
                      noteRequiredAfter: null,
                  };
            const gateEvidence = await this.resolveAdminQueueGateEvidence(
                row.organization_id,
                submitterUserId,
                row.id,
                submitGate
            );
            const contact = submitterUserId ? submitterContacts.get(submitterUserId) : undefined;
            out.push({
                id: row.id,
                slug: row.slug,
                status: row.status,
                launchSku: row.launch_sku,
                organizationId: row.organization_id,
                organizationName: organizationNames.get(row.organization_id) ?? "",
                productProfileId: row.product_profile_id,
                productName: row.product_profile?.name ?? null,
                tagline: row.product_profile?.tagline ?? null,
                websiteUrl: row.product_profile?.website_url ?? null,
                submitterUserId,
                submitterEmail: contact?.email ?? null,
                submitterDisplayName: contact?.displayName ?? null,
                reviewQueuedAt: row.review_queued_at,
                submissionKind: resolveAdminSubmissionKind(row, submitGate.noteRequiredAfter),
                submitGate,
                gateEvidence,
            });
        }
        return out;
    }

    async reviewEntry(params: {
        entryId: string;
        status: "approved" | "rejected";
        reviewerUserId: string;
        rejectionReason?: string;
    }): Promise<void> {
        const entry = await this.launchShowcaseRepository.findEntryById(params.entryId);
        if (!entry) {
            throw new AppError("Listing not found", 404);
        }
        if (entry.status !== "queued") {
            throw new AppError("Only queued listings can be reviewed", 400);
        }
        const profile = await this.launchShowcaseRepository.getProductProfileForEntry(
            entry.product_profile_id
        );
        const productName = profile?.name?.trim() || entry.slug;

        if (params.status === "approved") {
            await this.launchShowcaseRepository.setEntryStatus(
                entry.id,
                "approved",
                new Date().toISOString()
            );
            await this.launchShowcaseListingReviewNotificationService.notifyApproved({
                organizationId: entry.organization_id,
                submitterUserId: entry.created_by_user_id,
                entrySlug: entry.slug,
                productName,
            });
            return;
        }

        const rejectionReason = params.rejectionReason?.trim() ?? "";
        if (rejectionReason.length < LAUNCH_SHOWCASE_REJECTION_REASON_MIN_LENGTH) {
            throw new AppError(
                `Rejection reason is required (at least ${LAUNCH_SHOWCASE_REJECTION_REASON_MIN_LENGTH} characters)`,
                400
            );
        }

        await this.launchShowcaseRepository.setEntryStatus(entry.id, "rejected", null);
        await this.launchShowcaseRepository.setEntryReviewRejection(entry.id, {
            reason: rejectionReason,
            rejectedByUserId: params.reviewerUserId,
        });
        await this.launchShowcaseListingReviewNotificationService.notifyRejected({
            organizationId: entry.organization_id,
            submitterUserId: entry.created_by_user_id,
            entryId: entry.id,
            entrySlug: entry.slug,
            productName,
            rejectionReason,
        });
    }

    /** Remove one listed showcase post from a workspace entry; drops the post group when empty. */
    async deleteListedShowcasePost(
        organizationId: string,
        entryId: string,
        showcasePostId: string
    ): Promise<void> {
        await this.requireEntryInOrganization(entryId, organizationId);
        const post = await this.launchShowcaseRepository.findShowcasePostById(showcasePostId);
        if (!post) {
            throw new AppError("Showcase post not found", 404);
        }
        const group = await this.launchShowcaseRepository.findPostGroupById(post.post_group_id);
        if (!group || group.entry_id !== entryId) {
            throw new AppError("Showcase post not found", 404);
        }

        const postGroupId = post.post_group_id;
        await this.launchShowcaseRepository.deleteShowcasePostById(showcasePostId);

        const remaining = await this.launchShowcaseRepository.listPostsForPostGroups([postGroupId]);
        if (remaining.length === 0) {
            await this.launchShowcaseRepository.deletePostGroupById(postGroupId);
        }

        await this.launchShowcaseRepository.deleteEmptyPostGroupsForEntry(entryId);
    }

    /** Public preview bytes for an approved listing post (R2 `preview_storage_key`). */
    async loadPublicShowcasePostPreviewBuffer(
        showcasePostId: string
    ): Promise<{ buffer: Buffer; contentType: string } | null> {
        const post = await this.launchShowcaseRepository.findShowcasePostById(showcasePostId);
        if (!post) return null;
        const key = post.preview_storage_key?.trim();
        if (!key) return null;

        const group = await this.launchShowcaseRepository.findPostGroupById(post.post_group_id);
        if (!group) return null;
        const entry = await this.launchShowcaseRepository.findEntryById(group.entry_id);
        if (!entry || entry.status !== "approved") return null;

        if (!storageR2Repository.isConfigured()) return null;
        const { data } = await storageR2Repository.downloadObject(key);
        const bytes = Buffer.from(await data.arrayBuffer());
        return { buffer: bytes, contentType: data.type?.trim() || "image/webp" };
    }
}