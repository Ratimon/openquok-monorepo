import type { IntegrationManager } from "../integrations/integrationManager";
import type { IntegrationRepository } from "../repositories/IntegrationRepository";
import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { PostsRepository, SocialPostInsert } from "../repositories/PostsRepository";
import type { RefreshIntegrationService } from "./RefreshIntegrationService";
import type {
    LaunchShowcaseEntryStatus,
    LaunchShowcaseMediaKind,
    LaunchShowcasePlatform,
    ShowcaseOwnedPost,
    ShowcasePostMetrics,
} from "../data/types/launchShowcaseTypes";
import type { SocialPostLike } from "../utils/dtos/PostDTO";
import type { IntegrationLike } from "../utils/dtos/IntegrationDTO";
import type { SocialProvider } from "../integrations/social.integrations.interface";

import dayjs from "dayjs";

import {
    facebookGraphPageIdsCompare,
    facebookPageIdFromPermalinkUrl,
    isFacebookPageChannelIntegration,
    isFacebookUserProfileIntegration,
    fetchFacebookOwnedPostById,
    fetchFacebookShowcaseMetrics,
    listFacebookOwnedPosts,
} from "../integrations/providers/facebook/launchShowcaseOwnedPosts";
import {
    fetchInstagramOwnedPostById,
    fetchInstagramShowcaseMetrics,
    instagramGraphRootForProvider,
    listInstagramOwnedPosts,
} from "../integrations/providers/instagram/launchShowcaseOwnedPosts";
import { metaGraphIdFromPublicUrl } from "../integrations/providers/meta/metaGraphPublicUrlLookup";
import {
    fetchThreadsOwnedPostById,
    fetchThreadsShowcaseMetrics,
    listThreadsOwnedPosts,
} from "../integrations/providers/threads/launchShowcaseOwnedPosts";
import {
    fetchTiktokOwnedPostById,
    fetchTiktokShowcaseMetrics,
    listTiktokOwnedPosts,
} from "../integrations/providers/tiktok/launchShowcaseOwnedPosts";
import {
    fetchXOwnedPostById,
    fetchXShowcaseMetrics,
    listXOwnedPosts,
} from "../integrations/providers/x/launchShowcaseOwnedPosts";
import {
    fetchYoutubeOwnedPostById,
    fetchYoutubeShowcaseMetrics,
    listYoutubeOwnedPosts,
} from "../integrations/providers/youtube/launchShowcaseOwnedPosts";
import { AppError } from "../errors/AppError";
import { config } from "../config/GlobalConfig";
import { logger } from "../utils/Logger";
import { parseSocialPostUrl, providerIdentifierToShowcasePlatform } from "../utils/launchShowcase/launchShowcaseIngest";
import type { LaunchShowcaseBillingService } from "./LaunchShowcaseBillingService";
import type { NotificationService } from "./NotificationService";
import { showcaseMetricsFromAnalytics } from "../utils/launchShowcase/launchShowcaseIngest";
import {
    buildLaunchShowcaseAttachFailedNotification,
    isLaunchShowcaseAttachBillingFailure,
    LAUNCH_SHOWCASE_ATTACH_FAILED_ACCOUNT_PATH,
} from "../utils/notifications/buildLaunchShowcaseAttachFailedNotification";
import { persistShowcasePreviewImage } from "../utils/launchShowcase/persistShowcasePreviewImage";
import { resolveOwnedPostPreviewImageFields } from "../utils/launchShowcase/launchShowcasePublicPostDto";
import type { LaunchShowcaseOwnedPostPreviewDto } from "./LaunchShowcaseEntriesService";
import { resolveOnChartForPlatform } from "../utils/launchShowcase/launchShowcasePublicDisplayPolicy";
import { storageR2Repository } from "../repositories/index";

export type LaunchShowcaseIngestServiceDeps = {
    launchShowcaseRepository: LaunchShowcaseRepository;
    launchShowcaseBillingService: LaunchShowcaseBillingService;
    postsRepository: PostsRepository;
    integrationRepository: IntegrationRepository;
    integrationManager: IntegrationManager;
    refreshIntegrationService: RefreshIntegrationService;
    notificationService?: Pick<NotificationService, "inAppNotification">;
};

export class LaunchShowcaseIngestService {
    constructor(private readonly deps: LaunchShowcaseIngestServiceDeps) {}

    /** Lists posts the connected account owns (for import picker / URL validation). */
    async listOwnedPostsForIntegration(params: {
        organizationId: string;
        integrationId: string;
        maxResults?: number;
    }): Promise<ShowcaseOwnedPost[]> {
        const row = await this.ensureFreshIntegration(params.organizationId, params.integrationId);
        const platform = providerIdentifierToShowcasePlatform(row.provider_identifier);
        if (platform === "x") {
            const max = params.maxResults ?? this.xOwnedPostsMax();
            return listXOwnedPosts({
                accessToken: row.token,
                userId: row.internal_id,
                maxResults: max,
            });
        }
        if (platform === "youtube") {
            return listYoutubeOwnedPosts({
                accessToken: row.token,
                channelId: row.internal_id,
                maxResults: params.maxResults ?? 50,
            });
        }
        if (platform === "facebook") {
            return listFacebookOwnedPosts({
                accessToken: row.token,
                pageId: row.internal_id,
                maxResults: params.maxResults ?? 50,
            });
        }
        if (platform === "instagram") {
            return listInstagramOwnedPosts({
                accessToken: row.token,
                igUserId: row.internal_id,
                providerIdentifier: row.provider_identifier,
                maxResults: params.maxResults ?? 50,
            });
        }
        if (platform === "threads") {
            return listThreadsOwnedPosts({
                accessToken: row.token,
                threadsUserId: row.internal_id,
                maxResults: params.maxResults ?? 50,
            });
        }
        if (platform === "tiktok") {
            return listTiktokOwnedPosts({
                accessToken: row.token,
                username: row.name?.replace(/^@/, "") || null,
                maxResults: params.maxResults ?? 20,
            });
        }
        throw new AppError("This channel does not support showcase import yet", 400);
    }

    /**
     * Native import: prove ownership via the user-context list, insert `posts` for calendar,
     * and upsert showcase rows with the first metric snapshot.
     */
    async importNativePost(params: {
        organizationId: string;
        entryId: string;
        integrationId: string;
        postUrl: string;
        createdByUserId?: string | null;
        postGroupId?: string | null;
    }): Promise<{ showcasePostId: string; postGroupId: string }> {
        const parsed = parseSocialPostUrl(params.postUrl);
        if (!parsed) {
            throw new AppError("Unsupported or invalid post URL", 400);
        }

        let integrationRow = await this.resolveIntegrationForShowcasePost({
            organizationId: params.organizationId,
            integrationId: params.integrationId,
            platform: parsed.platform,
            postUrl: params.postUrl,
            graphLookupUrl: parsed.graphLookupUrl ?? null,
        });
        const integrationPlatform = providerIdentifierToShowcasePlatform(integrationRow.provider_identifier);
        if (integrationPlatform && integrationPlatform !== parsed.platform) {
            throw new AppError("This URL does not match the connected channel type", 400);
        }

        const resolved = await this.resolveOwnedPostWithFacebookFallback({
            organizationId: params.organizationId,
            integrationRow,
            platform: parsed.platform,
            externalId: parsed.externalId,
            graphLookupUrl: parsed.graphLookupUrl ?? null,
            postUrl: params.postUrl,
        });
        integrationRow = resolved.integrationRow;
        if (!resolved.owned) {
            throw this.facebookOwnedPostNotFoundError(integrationRow, parsed.platform, params.postUrl);
        }

        return this.persistShowcasePost({
            organizationId: params.organizationId,
            entryId: params.entryId,
            integrationId: integrationRow.id,
            owned: resolved.owned,
            source: "native",
            schedulerPostGroup: null,
            existingSchedulerPostId: null,
            createdByUserId: params.createdByUserId ?? null,
            attachPostGroupId: params.postGroupId ?? null,
        });
    }

    /** Resolves caption/title via the connected channel without persisting showcase rows. */
    async previewOwnedPost(params: {
        organizationId: string;
        integrationId: string;
        postUrl: string;
    }): Promise<LaunchShowcaseOwnedPostPreviewDto> {
        const parsed = parseSocialPostUrl(params.postUrl);
        if (!parsed) {
            throw new AppError("Unsupported or invalid post URL", 400);
        }

        let integrationRow = await this.resolveIntegrationForShowcasePost({
            organizationId: params.organizationId,
            integrationId: params.integrationId,
            platform: parsed.platform,
            postUrl: params.postUrl,
            graphLookupUrl: parsed.graphLookupUrl ?? null,
        });
        const integrationPlatform = providerIdentifierToShowcasePlatform(integrationRow.provider_identifier);
        if (integrationPlatform && integrationPlatform !== parsed.platform) {
            throw new AppError("This URL does not match the connected channel type", 400);
        }

        let owned: ShowcaseOwnedPost | null;
        try {
            const resolved = await this.resolveOwnedPostWithFacebookFallback({
                organizationId: params.organizationId,
                integrationRow,
                platform: parsed.platform,
                externalId: parsed.externalId,
                graphLookupUrl: parsed.graphLookupUrl ?? null,
                postUrl: params.postUrl,
            });
            integrationRow = resolved.integrationRow;
            owned = resolved.owned;
        } catch (error) {
            const message =
                error instanceof Error && error.message.trim()
                    ? error.message
                    : "Could not load this post from your connected channel.";
            throw new AppError(message, 400, { cause: error instanceof Error ? error : null });
        }
        if (!owned) {
            throw this.facebookOwnedPostNotFoundError(integrationRow, parsed.platform, params.postUrl);
        }

        const caption = owned.caption?.trim() ?? "";
        if (!caption) {
            throw new AppError("Your channel connected, but this post has no readable caption text.", 404);
        }

        const existingShowcasePost =
            await this.deps.launchShowcaseRepository.findShowcasePostByIntegrationExternal(
                integrationRow.id,
                owned.externalId
            );
        const { previewImageUrl, previewImageSourceUrl } = resolveOwnedPostPreviewImageFields({
            existingShowcasePost,
            owned,
        });

        return {
            platform: parsed.platform,
            title: owned.title,
            caption,
            postUrl: owned.postUrl,
            mediaKind: owned.mediaKind,
            previewImageUrl,
            previewImageSourceUrl,
        };
    }

    /**
     * After OpenQuok publishes to a network: attach to an approved listing when the channel is claimed and a slot is available.
     * Metric refresh on existing rows does not consume credits.
     */
    async afterOpenQuokPublish(params: {
        organizationId: string;
        post: SocialPostLike;
        releaseId: string | null;
        releaseUrl: string | null;
    }): Promise<void> {
        const { post, organizationId, releaseId, releaseUrl } = params;
        if (!releaseId?.trim() || releaseId === "missing") return;
        if (!post.integration_id) return;

        const platform = await this.resolvePlatformForPost(organizationId, post);
        if (!platform) return;

        const entries = await this.deps.launchShowcaseRepository.listApprovedEntriesForIntegration(
            post.integration_id
        );
        const entry = entries.find((e) => e.organization_id === organizationId) ?? entries[0];
        if (!entry) return;

        const existing = await this.deps.launchShowcaseRepository.findShowcasePostBySchedulerPostId(post.id);
        if (existing) {
            await this.recordSnapshot(existing.id, organizationId, post.integration_id, platform, releaseId.trim());
            return;
        }

        const owned: ShowcaseOwnedPost = {
            externalId: releaseId.trim(),
            postUrl: releaseUrl?.trim() || post.release_url || "",
            title: post.title,
            caption: post.content,
            publishedAt: post.publish_date,
            mediaKind: this.mediaKindFromPostImage(post.image),
            metrics: await this.fetchMetrics(organizationId, post.integration_id, platform, releaseId.trim()),
        };
        if (!owned.postUrl) {
            owned.postUrl = this.fallbackPostUrl(platform, owned.externalId);
        }

        try {
            await this.persistShowcasePost({
                organizationId,
                entryId: entry.id,
                integrationId: post.integration_id,
                owned,
                source: "openquok",
                schedulerPostGroup: post.post_group,
                existingSchedulerPostId: post.id,
                createdByUserId: post.created_by_user_id,
                attachPostGroupId: null,
            });
        } catch (err) {
            logger.warn({
                msg: "[LaunchShowcase] OpenQuok publish attach skipped",
                organizationId,
                postId: post.id,
                error: err instanceof Error ? err.message : String(err),
            });
            void this.notifyLaunchShowcaseAttachBillingFailure({
                organizationId,
                postId: post.id,
                err,
            });
        }
    }

    /** Daily snapshot pass for listed posts (at most one row per post per UTC day). */
    async runDailyMetricRefresh(): Promise<{ attempted: number; refreshed: number }> {
        const snapshotDate = utcDateString();
        const targets = await this.deps.launchShowcaseRepository.listPostsNeedingDailySnapshot(snapshotDate, [
            "x",
            "youtube",
            "facebook",
            "instagram",
            "threads",
            "tiktok",
        ]);
        let refreshed = 0;
        for (const target of targets) {
            try {
                const metrics = await this.fetchMetrics(
                    target.organization_id,
                    target.integration_id,
                    target.platform,
                    target.external_id
                );
                await this.deps.launchShowcaseRepository.upsertMetricSnapshot(target.id, snapshotDate, metrics);
                refreshed += 1;
            } catch (err) {
                logger.warn({
                    msg: "[LaunchShowcase] daily metric refresh failed for post",
                    showcasePostId: target.id,
                    platform: target.platform,
                    error: err instanceof Error ? err.message : String(err),
                });
            }
        }
        return { attempted: targets.length, refreshed };
    }

    private async persistShowcasePost(params: {
        organizationId: string;
        entryId: string;
        integrationId: string;
        owned: ShowcaseOwnedPost;
        source: "native" | "openquok";
        schedulerPostGroup: string | null;
        existingSchedulerPostId: string | null;
        createdByUserId: string | null;
        attachPostGroupId: string | null;
    }): Promise<{ showcasePostId: string; postGroupId: string }> {
        const entry = await this.deps.launchShowcaseRepository.findEntryById(params.entryId);
        if (!entry || entry.organization_id !== params.organizationId) {
            throw new AppError("Listing not found", 404);
        }
        const allowedStatuses: readonly LaunchShowcaseEntryStatus[] =
            params.source === "native"
                ? ["draft", "queued", "rejected", "approved"]
                : ["approved"];
        if (!allowedStatuses.includes(entry.status)) {
            throw new AppError("Launch listing is not approved", 400);
        }
        if (params.source === "openquok") {
            const onIntegration = await this.deps.launchShowcaseRepository.listApprovedEntriesForIntegration(
                params.integrationId
            );
            if (!onIntegration.some((e) => e.id === entry.id)) {
                throw new AppError("Launch listing is not approved", 400);
            }
        }

        const integrationRow = await this.deps.integrationRepository.getById(
            params.organizationId,
            params.integrationId
        );
        const platform =
            providerIdentifierToShowcasePlatform(integrationRow?.provider_identifier ?? "") ??
            (params.owned.mediaKind === "video" ? "youtube" : "x");

        let postGroupId = params.attachPostGroupId;

        if (!postGroupId && params.schedulerPostGroup) {
            const existingGroup = await this.deps.launchShowcaseRepository.findPostGroupBySchedulerGroup(
                entry.id,
                params.schedulerPostGroup
            );
            postGroupId = existingGroup?.id ?? null;
        }

        let schedulerPostId = params.existingSchedulerPostId;
        if (!postGroupId) {
            const existingShowcasePost =
                await this.deps.launchShowcaseRepository.findShowcasePostByIntegrationExternal(
                    params.integrationId,
                    params.owned.externalId
                );
            if (existingShowcasePost) {
                const existingGroup = await this.deps.launchShowcaseRepository.findPostGroupById(
                    existingShowcasePost.post_group_id
                );
                if (!existingGroup || existingGroup.entry_id !== entry.id) {
                    throw new AppError(
                        "This post is already showcased on another product listing",
                        409
                    );
                }
                postGroupId = existingGroup.id;
                if (params.source === "native" && existingShowcasePost.post_id) {
                    schedulerPostId = existingShowcasePost.post_id;
                }
            }
        }

        let createdNewGroup = false;
        if (!postGroupId) {
            await this.deps.launchShowcaseBillingService.requireCreditForNewShowcasePost({
                organizationId: params.organizationId,
                entry,
                source: params.source,
                createsNewGroup: true,
            });
            await this.deps.launchShowcaseBillingService.planNewPostGroup({
                organizationId: params.organizationId,
                entry,
            });
            const group = await this.deps.launchShowcaseRepository.insertPostGroup({
                entryId: entry.id,
                schedulerPostGroup: params.schedulerPostGroup,
                onChart: resolveOnChartForPlatform(platform),
                publishedAt: params.owned.publishedAt,
            });
            postGroupId = group.id;
            createdNewGroup = true;
        }

        if (params.source === "native" && !schedulerPostId) {
            const inserted = await this.insertNativeCalendarPost({
                organizationId: params.organizationId,
                integrationId: params.integrationId,
                owned: params.owned,
                createdByUserId: params.createdByUserId,
            });
            schedulerPostId = inserted.id;
        }

        if (!createdNewGroup && params.source === "openquok") {
            await this.deps.launchShowcaseBillingService.requireCreditForNewShowcasePost({
                organizationId: params.organizationId,
                entry,
                source: "openquok",
                createsNewGroup: false,
            });
        }

        const showcasePost = await this.deps.launchShowcaseRepository.upsertShowcasePost({
            postGroupId: postGroupId!,
            integrationId: params.integrationId,
            externalId: params.owned.externalId,
            postId: schedulerPostId,
            source: params.source,
            mediaKind: params.owned.mediaKind,
            platform: platform as LaunchShowcasePlatform,
            title: params.owned.title,
            caption: params.owned.caption,
            postUrl: params.owned.postUrl,
            publishedAt: params.owned.publishedAt,
        });

        const snapshotDate = utcDateString();
        await this.deps.launchShowcaseRepository.upsertMetricSnapshot(
            showcasePost.id,
            snapshotDate,
            params.owned.metrics
        );

        await this.maybePersistShowcasePreview({
            organizationId: params.organizationId,
            showcasePostId: showcasePost.id,
            previewSourceUrl: params.owned.previewSourceUrl,
        });

        if (createdNewGroup) {
            logger.info({
                msg: "[LaunchShowcase] new chart row",
                entryId: entry.id,
                postGroupId,
                source: params.source,
            });
        }

        const removedEmptyGroups = await this.deps.launchShowcaseRepository.deleteEmptyPostGroupsForEntry(
            entry.id,
            { keepPostGroupIds: [postGroupId!] }
        );
        if (removedEmptyGroups > 0) {
            logger.info({
                msg: "[LaunchShowcase] removed empty chart rows after import",
                entryId: entry.id,
                removedEmptyGroups,
            });
        }

        return { showcasePostId: showcasePost.id, postGroupId: postGroupId! };
    }

    /** Best-effort copy of ephemeral platform preview URLs into R2; import still succeeds on failure. */
    private async maybePersistShowcasePreview(params: {
        organizationId: string;
        showcasePostId: string;
        previewSourceUrl?: string | null;
    }): Promise<void> {
        const sourceUrl = params.previewSourceUrl?.trim();
        if (!sourceUrl) return;

        try {
            const key = await persistShowcasePreviewImage({
                organizationId: params.organizationId,
                showcasePostId: params.showcasePostId,
                previewSourceUrl: sourceUrl,
                storageR2Repository,
            });
            if (key) {
                await this.deps.launchShowcaseRepository.updateShowcasePostPreviewKey(params.showcasePostId, key);
            }
        } catch (err) {
            logger.warn({
                msg: "[LaunchShowcase] preview image persist failed",
                showcasePostId: params.showcasePostId,
                error: err instanceof Error ? err.message : String(err),
            });
        }
    }

    private async insertNativeCalendarPost(params: {
        organizationId: string;
        integrationId: string;
        owned: ShowcaseOwnedPost;
        createdByUserId: string | null;
    }): Promise<SocialPostLike> {
        const postGroup = this.deps.postsRepository.newPostGroup();
        const row: SocialPostInsert = {
            state: "PUBLISHED",
            publish_date: params.owned.publishedAt,
            organization_id: params.organizationId,
            integration_id: params.integrationId,
            content: params.owned.caption,
            delay: 0,
            post_group: postGroup,
            title: params.owned.title,
            description: null,
            parent_post_id: null,
            release_id: params.owned.externalId,
            release_url: params.owned.postUrl,
            settings: JSON.stringify({ launchShowcaseNativeImport: true }),
            image: null,
            interval_in_days: null,
            error: null,
            deleted_at: null,
            created_by_user_id: params.createdByUserId,
            note: null,
            is_agent_edited: false,
            is_reviewed: true,
        };
        const inserted = await this.deps.postsRepository.insertPostGroup([row]);
        return inserted[0]!;
    }

    private async resolveOwnedPost(params: {
        organizationId: string;
        integrationId: string;
        platform: LaunchShowcasePlatform;
        externalId: string;
        graphLookupUrl: string | null;
    }): Promise<ShowcaseOwnedPost | null> {
        const row = await this.ensureFreshIntegration(params.organizationId, params.integrationId);
        let externalId = params.externalId.trim();
        const skipFacebookGraphPreResolve =
            params.platform === "facebook" &&
            Boolean(
                params.graphLookupUrl?.trim() ||
                    externalId.startsWith("http://") ||
                    externalId.startsWith("https://")
            );
        if (params.graphLookupUrl && !skipFacebookGraphPreResolve) {
            const graphRoot =
                params.platform === "instagram"
                    ? instagramGraphRootForProvider(row.provider_identifier)
                    : null;
            if (graphRoot) {
                const resolved = await metaGraphIdFromPublicUrl(graphRoot, row.token, params.graphLookupUrl);
                if (resolved) externalId = resolved;
            }
        }
        if (params.platform === "x") {
            return fetchXOwnedPostById({
                accessToken: row.token,
                userId: row.internal_id,
                tweetId: externalId,
            });
        }
        if (params.platform === "youtube") {
            return fetchYoutubeOwnedPostById({
                accessToken: row.token,
                channelId: row.internal_id,
                videoId: externalId,
            });
        }
        if (params.platform === "facebook") {
            const permalinkUrl =
                params.graphLookupUrl?.trim() ||
                (externalId.startsWith("http://") || externalId.startsWith("https://")
                    ? externalId
                    : null);
            return fetchFacebookOwnedPostById({
                accessToken: row.token,
                pageId: row.internal_id,
                postId: externalId,
                permalinkUrl,
            });
        }
        if (params.platform === "instagram") {
            return fetchInstagramOwnedPostById({
                accessToken: row.token,
                igUserId: row.internal_id,
                mediaId: externalId,
                providerIdentifier: row.provider_identifier,
                permalinkUrl: params.graphLookupUrl?.trim() || null,
            });
        }
        if (params.platform === "threads") {
            return fetchThreadsOwnedPostById({
                accessToken: row.token,
                threadsUserId: row.internal_id,
                mediaId: externalId,
            });
        }
        if (params.platform === "tiktok") {
            return fetchTiktokOwnedPostById({
                accessToken: row.token,
                videoId: externalId,
                username: row.name?.replace(/^@/, "") || null,
            });
        }
        return null;
    }

    private async fetchMetrics(
        organizationId: string,
        integrationId: string,
        platform: LaunchShowcasePlatform,
        externalId: string
    ): Promise<ShowcasePostMetrics> {
        const row = await this.ensureFreshIntegration(organizationId, integrationId);
        if (platform === "x") {
            return fetchXShowcaseMetrics(row.token, externalId);
        }
        if (platform === "youtube") {
            return fetchYoutubeShowcaseMetrics(row.token, row.internal_id, externalId);
        }
        if (platform === "facebook") {
            return fetchFacebookShowcaseMetrics(row.token, externalId);
        }
        if (platform === "instagram") {
            return fetchInstagramShowcaseMetrics(row.token, externalId, row.provider_identifier);
        }
        if (platform === "threads") {
            return fetchThreadsShowcaseMetrics(row.token, externalId);
        }
        if (platform === "tiktok") {
            return fetchTiktokShowcaseMetrics(row.token, externalId);
        }
        const provider = this.deps.integrationManager.getSocialIntegration(row.provider_identifier);
        if (provider?.postAnalytics) {
            const rows = await provider.postAnalytics(row.internal_id, row.token, externalId, 7);
            return showcaseMetricsFromAnalytics(rows);
        }
        return { viewCount: null, likeCount: null, commentCount: null, shareCount: null };
    }

    private async recordSnapshot(
        showcasePostId: string,
        organizationId: string,
        integrationId: string,
        platform: LaunchShowcasePlatform,
        externalId: string
    ): Promise<void> {
        const snapshotDate = utcDateString();
        const has = await this.deps.launchShowcaseRepository.hasSnapshotForDate(showcasePostId, snapshotDate);
        if (has) return;
        const metrics = await this.fetchMetrics(organizationId, integrationId, platform, externalId);
        await this.deps.launchShowcaseRepository.upsertMetricSnapshot(showcasePostId, snapshotDate, metrics);
    }

    private async resolveIntegrationForShowcasePost(params: {
        organizationId: string;
        integrationId: string;
        platform: LaunchShowcasePlatform;
        postUrl: string;
        graphLookupUrl: string | null;
    }): Promise<IntegrationLike> {
        const selected = await this.ensureFreshIntegration(params.organizationId, params.integrationId);
        if (params.platform !== "facebook") {
            return selected;
        }

        const permalink = params.graphLookupUrl ?? params.postUrl;
        const urlPageId = facebookPageIdFromPermalinkUrl(permalink);
        if (!urlPageId) {
            return selected;
        }

        const allFacebook = await this.listActiveFacebookIntegrations(params.organizationId);

        for (const row of allFacebook) {
            if (row.internal_id?.trim() === urlPageId) {
                return this.ensureFreshIntegration(params.organizationId, row.id);
            }
        }

        const pageChannels = allFacebook.filter((row) => isFacebookPageChannelIntegration(row));

        if (pageChannels.length === 1 && urlPageId !== pageChannels[0]!.internal_id?.trim()) {
            const sole = pageChannels[0]!;
            const fresh = await this.ensureFreshIntegration(params.organizationId, sole.id);
            const compare = await facebookGraphPageIdsCompare(fresh.token, urlPageId, fresh.internal_id);
            if (compare === "same" || compare === "unknown") {
                return fresh;
            }
        }

        for (const row of pageChannels) {
            const fresh = await this.ensureFreshIntegration(params.organizationId, row.id);
            const internal = fresh.internal_id?.trim() ?? "";
            if (!internal) continue;
            const compare = await facebookGraphPageIdsCompare(fresh.token, urlPageId, internal);
            if (compare === "same") {
                return fresh;
            }
        }

        if (isFacebookPageChannelIntegration(selected)) {
            return selected;
        }

        return selected;
    }

    private async resolveOwnedPostWithFacebookFallback(params: {
        organizationId: string;
        integrationRow: IntegrationLike;
        platform: LaunchShowcasePlatform;
        externalId: string;
        graphLookupUrl: string | null;
        postUrl: string;
    }): Promise<{ owned: ShowcaseOwnedPost | null; integrationRow: IntegrationLike }> {
        let integrationRow = params.integrationRow;
        let owned = await this.resolveOwnedPost({
            organizationId: params.organizationId,
            integrationId: integrationRow.id,
            platform: params.platform,
            externalId: params.externalId,
            graphLookupUrl: params.graphLookupUrl,
        });
        if (!owned && params.platform === "facebook") {
            const retry = await this.resolveOwnedPostAcrossFacebookPageChannels({
                organizationId: params.organizationId,
                platform: params.platform,
                externalId: params.externalId,
                graphLookupUrl: params.graphLookupUrl,
                postUrl: params.postUrl,
            });
            if (retry.owned) {
                owned = retry.owned;
                integrationRow = retry.integrationRow ?? integrationRow;
            }
        }
        return { owned, integrationRow };
    }

    private async listActiveFacebookIntegrations(organizationId: string): Promise<IntegrationLike[]> {
        const rows = await this.deps.integrationRepository.listByOrganization(organizationId);
        return rows.filter(
            (row) => !row.deleted_at && !row.disabled && row.provider_identifier === "facebook"
        );
    }

    private async resolveOwnedPostAcrossFacebookPageChannels(params: {
        organizationId: string;
        platform: LaunchShowcasePlatform;
        externalId: string;
        graphLookupUrl: string | null;
        postUrl: string;
    }): Promise<{ owned: ShowcaseOwnedPost | null; integrationRow: IntegrationLike | null }> {
        const permalink = params.graphLookupUrl ?? params.postUrl;
        const urlPageId = facebookPageIdFromPermalinkUrl(permalink);
        const pageChannels = (await this.listActiveFacebookIntegrations(params.organizationId)).filter(
            (row) => isFacebookPageChannelIntegration(row)
        );
        const candidateRows = pageChannels;
        const ordered = [...candidateRows].sort((a, b) => {
            const aExact = urlPageId && a.internal_id?.trim() === urlPageId ? 0 : 1;
            const bExact = urlPageId && b.internal_id?.trim() === urlPageId ? 0 : 1;
            return aExact - bExact;
        });

        for (const row of ordered) {
            const fresh = await this.ensureFreshIntegration(params.organizationId, row.id);
            if (urlPageId) {
                const internal = fresh.internal_id?.trim() ?? "";
                if (internal && internal !== urlPageId) {
                    const compare = await facebookGraphPageIdsCompare(fresh.token, urlPageId, internal);
                    if (compare === "different") {
                        continue;
                    }
                }
            }
            const owned = await this.resolveOwnedPost({
                organizationId: params.organizationId,
                integrationId: fresh.id,
                platform: params.platform,
                externalId: params.externalId,
                graphLookupUrl: params.graphLookupUrl,
            });
            if (owned) {
                return { owned, integrationRow: fresh };
            }
        }

        return { owned: null, integrationRow: null };
    }

    private facebookOwnedPostNotFoundError(
        integrationRow: IntegrationLike,
        platform: LaunchShowcasePlatform,
        _postUrl: string
    ): AppError {
        if (platform === "facebook" && isFacebookUserProfileIntegration(integrationRow)) {
            return new AppError(
                "This Facebook connection is a personal profile, not a Facebook Page. In step 2, select your Page channel (for example Openquok) — Page posts cannot be loaded with a personal profile token.",
                400
            );
        }
        return new AppError("This post was not found on the connected account", 404);
    }

    private async ensureFreshIntegration(organizationId: string, integrationId: string): Promise<IntegrationLike> {
        let row = await this.deps.integrationRepository.getById(organizationId, integrationId);
        if (!row || row.deleted_at) {
            throw new AppError("Channel not found", 404);
        }
        const provider = this.deps.integrationManager.getSocialIntegration(row.provider_identifier) as SocialProvider | null;
        const exp = row.token_expiration ? dayjs(row.token_expiration) : null;
        const expired = !exp || !exp.isValid() || exp.isBefore(dayjs());
        if (expired) {
            const refreshed = await this.deps.refreshIntegrationService.refresh(row);
            if (refreshed === false || !refreshed.accessToken) {
                throw new AppError("Channel connection expired. Reconnect the channel and try again.", 503);
            }
            row = (await this.deps.integrationRepository.getById(organizationId, integrationId)) ?? row;
            row = { ...row, token: refreshed.accessToken };
            if (provider?.refreshWait) {
                await new Promise((r) => setTimeout(r, 10_000));
            }
        }
        return row;
    }

    private async resolvePlatformForPost(
        organizationId: string,
        post: SocialPostLike
    ): Promise<LaunchShowcasePlatform | null> {
        if (!post.integration_id) return null;
        const row = await this.deps.integrationRepository.getById(organizationId, post.integration_id);
        return providerIdentifierToShowcasePlatform(row?.provider_identifier ?? "");
    }

    private mediaKindFromPostImage(imageColumn: string | null): LaunchShowcaseMediaKind {
        if (!imageColumn?.trim()) return "text";
        try {
            const parsed = JSON.parse(imageColumn) as { items?: { path?: string }[] };
            const items = parsed.items ?? [];
            if (items.length === 0) return "text";
            const path = items[0]?.path?.toLowerCase() ?? "";
            if (path.endsWith(".mp4") || path.endsWith(".mov") || path.endsWith(".webm")) return "video";
            return "image";
        } catch {
            return "image";
        }
    }

    private fallbackPostUrl(platform: LaunchShowcasePlatform, externalId: string): string {
        if (platform === "youtube") return `https://www.youtube.com/watch?v=${encodeURIComponent(externalId)}`;
        if (platform === "facebook") return `https://www.facebook.com/${externalId}`;
        if (platform === "instagram") return `https://www.instagram.com/p/${encodeURIComponent(externalId)}/`;
        if (platform === "threads") return `https://www.threads.net/post/${encodeURIComponent(externalId)}`;
        if (platform === "tiktok") return `https://www.tiktok.com/video/${encodeURIComponent(externalId)}`;
        return `https://x.com/i/status/${externalId}`;
    }

    private xOwnedPostsMax(): number {
        const cfg = (config as { launchShowcase?: { xOwnedPostsMaxResults?: number } }).launchShowcase;
        return cfg?.xOwnedPostsMaxResults ?? 100;
    }

    /** Best-effort; never throws — publish already succeeded on the network. */
    private async notifyLaunchShowcaseAttachBillingFailure(params: {
        organizationId: string;
        postId: string;
        err: unknown;
    }): Promise<void> {
        if (!isLaunchShowcaseAttachBillingFailure(params.err)) return;

        const chartIncluded = await this.deps.launchShowcaseBillingService.chartAutoListIncludedForOrganization(
            params.organizationId
        );
        if (chartIncluded) return;

        const notificationService = this.deps.notificationService;
        if (!notificationService) return;

        const { subject, message } = buildLaunchShowcaseAttachFailedNotification(params.err);
        try {
            await notificationService.inAppNotification(
                params.organizationId,
                subject,
                message,
                false,
                false,
                "info",
                LAUNCH_SHOWCASE_ATTACH_FAILED_ACCOUNT_PATH
            );
        } catch (notifyErr) {
            logger.warn({
                msg: "[LaunchShowcase] Failed to notify chart attach billing failure",
                organizationId: params.organizationId,
                postId: params.postId,
                error: notifyErr instanceof Error ? notifyErr.message : String(notifyErr),
            });
        }
    }
}

function utcDateString(): string {
    return new Date().toISOString().slice(0, 10);
}