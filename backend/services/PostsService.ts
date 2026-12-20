import type { IntegrationService } from "./IntegrationService";
import type { IntegrationManager } from "../integrations/integrationManager";
import type { IntegrationConnectionService } from "./IntegrationConnectionService";
import type { OrganizationRepository } from "../repositories/OrganizationRepository";
import type { PostThreadReplyInsert, PostsRepository, SocialPostInsert } from "../repositories/PostsRepository";
import type CacheService from "../connections/cache/CacheService";
import type CacheInvalidationService from "../connections/cache/CacheInvalidationService";
import type { SubscriptionGuardService } from "../guards/subscription/SubscriptionGuardService";
import type { LaunchShowcaseIngestService } from "./LaunchShowcaseIngestService";
import type {
    PostMediaItemInput,
    PostStateDb,
    RepeatIntervalKey,
    PostCommentLike,
    PostThreadReplyLike,
    SocialPostDTO,
    SocialPostLike,
} from "../utils/dtos/PostDTO";
import { PostDTOMapper } from "../utils/dtos/PostDTO";
import type { AnalyticsData, SocialProvider } from "../integrations/social.integrations.interface";
import type { RefreshIntegrationService } from "./RefreshIntegrationService";
import type { IntegrationLike } from "../utils/dtos/IntegrationDTO";
import dayjs from "dayjs";
import {
    extractFollowUpRepliesFromPostSettingsColumn,
    extractFollowUpRepliesFromProviderSettingsObject,
    parsePostImageColumn,
    parsePostSettingsJson,
    parseProviderThreadsPreviewFromPostSettings,
    replyChainBucketForProvider,
    repeatIntervalToDays,
} from "../utils/dtos/PostDTO";
import { stripComposerBodyForEditor } from "../utils/content/stripComposerBodyForEditor";
import { validateScheduledCaptionsForIntegration } from "../utils/content/validateProviderCaptionLength";
import { resolvePublishIntegrationIds } from "../utils/posts/crossAccountPublishChannels";
import { expandRecurringPostsForCalendarRange } from "../utils/posts/expandRecurringPostsForCalendarRange";
import { storageR2Repository } from "../repositories/index";
import { UploadFactory } from "../connections/upload/upload.factory";
import type { IUploadProvider } from "../connections/upload/upload.interface";
import {
    assertHandoffReadableState,
    assertMemberBrowserHandoffPost,
    buildMemberBrowserHandoffDto,
    fileNameFromMediaPath,
    handoffMediaItemAtIndex,
    parseReleaseFieldsFromHandoffUrl,
    type MemberBrowserHandoffDto,
} from "../utils/posts/memberBrowserHandoff";

import { AppError } from "../errors/AppError";
import { ProviderAccessTokenExpiredError } from "../errors/ProviderIntegrationErrors";
import { config } from "../config/GlobalConfig";
import { logger } from "../utils/Logger";
import { SubscriptionSection } from "openquok-common";

const DEFAULT_TAG_COLOR = "#6366f1";

/** Prefix for {@link PostsService.listPostsForCalendar} cache keys (`posts:calendar:list:${organizationId}:…`). */
export const POSTS_CALENDAR_LIST_CACHE_PREFIX = "posts:calendar:list";

/** Domain-scoped cache key prefixes (social posts / calendar / tags). */
const CACHE_KEYS = {
    POSTS: "posts",
    /** Full key = `${POSTS_GROUP}:${postGroup}` */
    POSTS_GROUP: "posts:group",
    /** Full key = `${POSTS_TAGS_LIST}:${organizationId}` */
    POSTS_TAGS_LIST: "posts:tags:list",
    /**
     * Full key = `${POSTS_CALENDAR_LIST}:${organizationId}:${startIso}:${endIso}:${integrationKey}`.
     * `integrationKey` is sorted ids or `all` when no filter.
     */
    POSTS_CALENDAR_LIST: POSTS_CALENDAR_LIST_CACHE_PREFIX,
    /** Full key = `${POSTS_PREVIEW}:${postId}` (public preview with share=true). */
    POSTS_PREVIEW: "posts:preview",
};

const POSTS_CACHE_TTL_SEC = 300;

/** Same TTL strategy as {@link IntegrationService} analytics cache (short in dev). */
const POST_ANALYTICS_CACHE_TTL_SEC =
    !process.env.NODE_ENV || process.env.NODE_ENV === "development" ? 1 : 3600;

function sleepMs(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function tagsListCacheKey(organizationId: string): string {
    return `${CACHE_KEYS.POSTS_TAGS_LIST}:${organizationId}`;
}

function calendarPostsCacheKey(params: {
    organizationId: string;
    startIso: string;
    endIso: string;
    integrationIds?: string[] | null;
}): string {
    const integrationKey =
        params.integrationIds != null && params.integrationIds.length > 0
            ? [...params.integrationIds].sort().join(",")
            : "all";
    return `${CACHE_KEYS.POSTS_CALENDAR_LIST}:${params.organizationId}:${params.startIso}:${params.endIso}:${integrationKey}`;
}

/**
 * Drops cached calendar ranges for a workspace (API reads via {@link PostsService.listPostsForCalendar}).
 * Used by {@link PostsService} on mutations and by the scheduled-publish worker (repository updates bypass the service).
 */
export async function invalidatePostsCalendarListCachesForOrganization(
    organizationId: string,
    cacheInvalidator?: CacheInvalidationService,
    cache?: CacheService
): Promise<void> {
    const pattern = `${POSTS_CALENDAR_LIST_CACHE_PREFIX}:${organizationId}:*`;
    if (cacheInvalidator) {
        try {
            await cacheInvalidator.invalidatePattern(pattern);
            return;
        } catch (error) {
            logger.error({
                msg: "Error invalidating posts calendar list cache pattern",
                organizationId,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }
    if (cache) {
        try {
            await cache.delPattern(pattern);
        } catch (error) {
            logger.error({
                msg: "Error deleting posts calendar list cache pattern (fallback)",
                organizationId,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }
}

function dayStartUtcIso(d: Date): string {
    const x = new Date(d.getTime());
    x.setUTCHours(0, 0, 0, 0);
    return x.toISOString();
}

function addMinutes(d: Date, minutes: number): Date {
    return new Date(d.getTime() + minutes * 60 * 1000);
}

function parsePostingTimesMinutes(postingTimesJson: string | null | undefined): number[] {
    if (!postingTimesJson) return [];
    try {
        const raw = JSON.parse(postingTimesJson) as unknown;
        const arr = Array.isArray(raw) ? raw : [];
        const minutes = arr
            .map((x: any) => (typeof x?.time === "number" ? x.time : Number.NaN))
            .filter((n) => Number.isFinite(n) && n >= 0 && n < 24 * 60) as number[];
        return minutes;
    } catch {
        return [];
    }
}

/** Human-readable platform label for SEO / previews from `integrations.provider_identifier`. */
function socialPlatformLabelFromProviderIdentifier(
    integrationManager: IntegrationManager,
    providerIdentifier: string | null | undefined
): string | null {
    const id = (providerIdentifier ?? "").trim().toLowerCase();
    if (!id) return null;

    const FALLBACK: Record<string, string> = {
        facebook: "Facebook",
        instagram: "Instagram",
        "instagram-business": "Instagram",
        "instagram-standalone": "Instagram",
        youtube: "YouTube",
        tiktok: "TikTok",
        x: "X",
        threads: "Threads",
    };
    if (FALLBACK[id]) return FALLBACK[id];

    const registered = integrationManager.getSocialIntegration(id);
    if (registered?.name) return registered.name;

    return id
        .split("-")
        .map((w) => (w.length > 0 ? w[0]!.toUpperCase() + w.slice(1).toLowerCase() : ""))
        .join(" ");
}

export type CreatePostInput = {
    organizationId: string;
    authUserId: string;
    body: string;
    /** Optional per-integration body overrides. */
    bodiesByIntegrationId?: Record<string, string> | null;
    /** Optional per-integration provider settings (e.g. Threads thread finisher). */
    providerSettingsByIntegrationId?: Record<string, Record<string, unknown>> | null;
    /** Image attachments; stored as JSON in `posts.image`. */
    media?: PostMediaItemInput[] | null;
    /** Optional per-integration media overrides (customize mode). */
    mediaByIntegrationId?: Record<string, PostMediaItemInput[]> | null;
    integrationIds: string[];
    isGlobal: boolean;
    scheduledAtIso: string;
    repeatInterval: RepeatIntervalKey | null;
    tagNames: string[];
    status: "draft" | "scheduled";
};

/**
 * Programmatic post creation input (organization API key auth).
 * No auth user JWT is available; `created_by_user_id` is stored as null.
 * Pass `publicUserId` (token owner) so platform admins bypass plan limits.
 */
export type CreatePostProgrammaticInput = Omit<CreatePostInput, "authUserId"> & {
    /** Token owner `public.users.id` for platform-admin billing bypass. */
    publicUserId?: string;
    /** When true or omitted on `POST /public/posts`, sets `is_agent_edited`. CLI should send `true`. */
    isAgent?: boolean;
    /** Optional kanban review checklist for humans (stored on every row in the group). */
    note?: string | null;
};

export type PostGroupDetails = {
    postGroup: string;
    organizationId: string;
    isGlobal: boolean;
    repeatInterval: RepeatIntervalKey | null;
    publishDateIso: string;
    status: "draft" | "scheduled";
    integrationIds: string[];
    /** Canonical global body best-effort for edit mode. */
    body: string;
    /** Always provided for edit mode; includes all selected integrations (even if equal to body). */
    bodiesByIntegrationId: Record<string, string>;
    media: PostMediaItemInput[];
    /** Per-integration attachments from each post row's `image` column (edit mode). */
    mediaByIntegrationId: Record<string, PostMediaItemInput[]>;
    tagNames: string[];
    /** All post row ids in this group (for preview/debug tooling). */
    postIds?: string[];
    /**
     * Per-integration provider payload from each post row (`settings.providerSettings`),
     * with `threads.replies` refreshed from `post_thread_replies` when rows exist (edit mode parity with public preview).
     */
    providerSettingsByIntegrationId?: Record<string, Record<string, unknown>>;
};

export type { PostMediaItemInput, RepeatIntervalKey } from "../utils/dtos/PostDTO";

export class PostsService {
    constructor(
        private readonly postsRepository: PostsRepository,
        private readonly integrationConnectionService: IntegrationConnectionService,
        private readonly integrationService: IntegrationService,
        private readonly organizationRepository: OrganizationRepository,
        private readonly integrationManager: IntegrationManager,
        private readonly refreshIntegrationService: RefreshIntegrationService,
        private readonly cache?: CacheService,
        private readonly cacheInvalidator?: CacheInvalidationService,
        private readonly subscriptionGuard?: SubscriptionGuardService,
        private readonly launchShowcaseIngest?: Pick<LaunchShowcaseIngestService, "afterOpenQuokPublish">
    ) {}

    async findFreeSlot(organizationId: string, authUserId: string): Promise<string> {
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);
        return this._findFreeSlotForOrganization(organizationId, null);
    }

    /**
     * Programmatic find-slot (org API key auth) for `{api.prefix}/public/posts/find-slot/:integrationId?`.
     * When `integrationId` is provided, only that channel's `posting_times` contribute to the candidate list;
     * otherwise all of the organization's integrations are considered (same as session UX).
     */
    async findFreeSlotProgrammatic(organizationId: string, integrationId?: string | null): Promise<string> {
        return this._findFreeSlotForOrganization(organizationId, integrationId ?? null);
    }

    private async _findFreeSlotForOrganization(
        organizationId: string,
        integrationId: string | null
    ): Promise<string> {
        const all = await this.integrationService.listByOrganization(organizationId);
        const integrations = integrationId ? all.filter((i) => i.id === integrationId) : all;
        const minutes = [
            ...new Set(
                integrations
                    .flatMap((i) => parsePostingTimesMinutes((i as any).posting_times))
                    .filter((n) => Number.isFinite(n))
            ),
        ].sort((a, b) => a - b);

        // Fallback: if no posting times exist, suggest "now" (exact datetime), like a generic scheduler.
        if (minutes.length === 0) {
            return new Date().toISOString();
        }

        const now = Date.now();
        // search day-by-day for the first posting-time slot that is in the future and not taken.
        for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
            const dayStart = new Date(dayStartUtcIso(new Date(now + dayOffset * 24 * 60 * 60 * 1000)));
            for (const m of minutes) {
                const candidate = addMinutes(dayStart, m);
                if (candidate.getTime() <= now + 60 * 1000) continue;
                const iso = candidate.toISOString();
                const taken = await this.postsRepository.hasQueueSlotTaken(organizationId, iso);
                if (!taken) return iso;
            }
        }

        // Worst case: return first slot tomorrow at first posting time.
        const tomorrowStart = new Date(dayStartUtcIso(new Date(now + 24 * 60 * 60 * 1000)));
        return addMinutes(tomorrowStart, minutes[0]!).toISOString();
    }

    private async listIntegrationIdsForCustomerGroup(organizationId: string, customerGroupId: string): Promise<string[]> {
        const all = await this.integrationService.listByOrganization(organizationId);
        return all.filter((i) => i.customer_id === customerGroupId).map((i) => i.id);
    }

    async listTags(organizationId: string, authUserId: string) {
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);
        const cacheKey = tagsListCacheKey(organizationId);
        const factory = async () => this.postsRepository.listTagsByOrganization(organizationId);
        if (this.cache) {
            return this.cache.getOrSet(cacheKey, factory, POSTS_CACHE_TTL_SEC);
        }
        return factory();
    }

    async createTag(organizationId: string, authUserId: string, name: string, color?: string) {
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);
        const trimmed = name.trim();
        if (!trimmed.length) {
            throw new AppError("Tag name is required", 400);
        }
        if (trimmed.length > 120) {
            throw new AppError("Tag name is too long", 400);
        }
        const c = color?.trim() || DEFAULT_TAG_COLOR;
        try {
            const created = await this.postsRepository.insertTag(organizationId, trimmed, c);
            await this._invalidateOrganizationPostsListCaches({ organizationId });
            return created;
        } catch {
            const existing = await this.postsRepository.findTagByOrgAndName(organizationId, trimmed);
            if (existing) {
                await this._invalidateOrganizationPostsListCaches({ organizationId });
                return existing;
            }
            throw new AppError("Could not save tag", 500);
        }
    }

    async deleteTag(organizationId: string, authUserId: string, tagId: string): Promise<void> {
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);
        const deleted = await this.postsRepository.softDeleteTagForOrganization(organizationId, tagId);
        if (!deleted) {
            throw new AppError("Tag not found", 404);
        }
        await this._invalidateOrganizationPostsListCaches({ organizationId });
    }

    private async buildPostGroupInsert(input: {
        organizationId: string;
        /** Auth user id (Supabase auth.uid()) when called via JWT routes. */
        authUserId?: string | null;
        /** Token owner `public.users.id` when called via programmatic/MCP (no auth UUID). */
        publicUserId?: string | null;
        postGroup: string;
        body: string;
        bodiesByIntegrationId?: Record<string, string> | null;
        providerSettingsByIntegrationId?: Record<string, Record<string, unknown>> | null;
        media?: PostMediaItemInput[] | null;
        mediaByIntegrationId?: Record<string, PostMediaItemInput[]> | null;
        integrationIds: string[];
        isGlobal: boolean;
        scheduledAtIso: string;
        repeatInterval: RepeatIntervalKey | null;
        tagNames: string[];
        status: "draft" | "scheduled";
        /** When scheduling and this flag is true, skip the "slot taken" check. */
        allowTakenSlot?: boolean;
        /**
         * Programmatic API key auth: skip membership checks and do not attempt to resolve `created_by_user_id`.
         * Only safe when the caller is already scoped to `organizationId` by the API key.
         */
        skipMembershipCheck?: boolean;
        /** When set, applied to every inserted row (create/replace). */
        reviewFields?: {
            note?: string | null;
            isAgentEdited?: boolean;
            isReviewed?: boolean;
        };
    }): Promise<{ postGroup: string; toInsert: SocialPostInsert[]; tagIds: string[] }> {
        const {
            organizationId,
            authUserId = null,
            publicUserId = null,
            postGroup,
            body,
            bodiesByIntegrationId,
            providerSettingsByIntegrationId,
            media,
            mediaByIntegrationId,
            integrationIds,
            isGlobal,
            scheduledAtIso,
            repeatInterval,
            tagNames,
            status,
            allowTakenSlot = false,
            skipMembershipCheck = false,
            reviewFields,
        } = input;

        const reviewNote = reviewFields?.note ?? null;
        const reviewIsAgentEdited = reviewFields?.isAgentEdited ?? false;
        const reviewIsReviewed = reviewFields?.isReviewed ?? false;

        if (!skipMembershipCheck) {
            if (!authUserId) {
                throw new AppError("Not authenticated", 401);
            }
            await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);
        }

        const rows = await this.integrationService.listByOrganization(organizationId);
        const allowed = new Set(rows.filter((r) => r.deleted_at == null).map((r) => r.id));
        const providerByIntegrationId = new Map(rows.map((r) => [r.id, (r.provider_identifier ?? "").toLowerCase()]));
        const integrationRowById = new Map(rows.map((r) => [r.id, r]));

        const uniqueIds = [...new Set(integrationIds)];
        for (const id of uniqueIds) {
            if (!allowed.has(id)) {
                throw new AppError("One or more channels are not in this workspace", 400);
            }
        }
        this.assertIntegrationsNotDisabled(rows, uniqueIds);

        const mediaCountForIntegration = (integrationId: string): number => {
            const rowMedia = mediaByIntegrationId?.[integrationId] ?? media;
            return Array.isArray(rowMedia) ? rowMedia.length : 0;
        };

        const publishMessageForIntegration = (integrationId: string): string => {
            const providerIdentifier = providerByIntegrationId.get(integrationId) ?? "";
            const provider = providerIdentifier
                ? this.integrationManager.getSocialIntegration(providerIdentifier)
                : null;
            const rawMessage = isGlobal
                ? body
                : (bodiesByIntegrationId?.[integrationId] ?? body);
            return stripComposerBodyForEditor(provider?.editor ?? "normal", rawMessage);
        };

        const publishIntegrationIds = resolvePublishIntegrationIds({
            integrationIds: uniqueIds,
            providerSettingsByIntegrationId,
            publishMessageForIntegration,
            mediaCountForIntegration,
        });

        if (status === "scheduled" && publishIntegrationIds.length === 0) {
            throw new AppError("Select at least one channel to schedule", 400);
        }

        for (const integrationId of publishIntegrationIds) {
            const providerIdentifier = providerByIntegrationId.get(integrationId) ?? "";
            if (!providerIdentifier) continue;
            const provider = this.integrationManager.getSocialIntegration(providerIdentifier);
            if (!provider) continue;

            const rawMessage = isGlobal
                ? body
                : (bodiesByIntegrationId?.[integrationId] ?? body);
            const publishMessage = publishMessageForIntegration(integrationId);

            if (status === "scheduled") {
                const captionError = validateScheduledCaptionsForIntegration({
                    providerIdentifier,
                    provider,
                    additionalSettings: integrationRowById.get(integrationId)?.additional_settings,
                    mainMessage: publishMessage,
                    mainRawMessage: rawMessage,
                    providerSettings: providerSettingsByIntegrationId?.[integrationId],
                });
                if (captionError) {
                    throw new AppError(captionError, 400);
                }
            }

            const validationMessage = provider.validateCreatePost?.({
                status,
                mediaCount: mediaCountForIntegration(integrationId),
                message: publishMessage,
                rawMessage,
                providerSettings: providerSettingsByIntegrationId?.[integrationId],
                additionalSettings: integrationRowById.get(integrationId)?.additional_settings,
            });
            if (typeof validationMessage === "string" && validationMessage.trim().length > 0) {
                throw new AppError(validationMessage, 400);
            }
        }

        const scheduledDate = new Date(scheduledAtIso);
        if (Number.isNaN(scheduledDate.getTime())) {
            throw new AppError("Invalid schedule time", 400);
        }

        const publishIso = scheduledDate.toISOString();

        if (status === "scheduled" && !allowTakenSlot) {
            const taken = await this.postsRepository.hasQueueSlotTaken(organizationId, publishIso);
            if (taken) {
                throw new AppError("That time slot is already taken; pick another.", 409);
            }
        }

        const normalizedTagNames = [...new Set(tagNames.map((t) => t.trim()).filter(Boolean))].slice(0, 50);
        const tagIds = await this.resolveTagIds(organizationId, normalizedTagNames);

        let createdByUserId: string | null = null;
        if (!skipMembershipCheck && authUserId) {
            const { userId } = await this.organizationRepository.findUserIdByAuthId(authUserId);
            createdByUserId = userId ?? null;
        }

        const baseSettings = { isGlobal, repeatInterval: repeatInterval ?? null };
        const intervalDays = repeatIntervalToDays(repeatInterval);

        const state: PostStateDb = status === "draft" ? "DRAFT" : "QUEUE";

        const serializeImageColumn = (items: PostMediaItemInput[] | null | undefined): string | null =>
            items && items.length > 0 ? JSON.stringify({ v: 1, items }) : null;

        const globalImageColumn = serializeImageColumn(media);

        const baseRow: Omit<SocialPostInsert, "integration_id"> = {
            state,
            publish_date: publishIso,
            organization_id: organizationId,
            content: body,
            delay: 0,
            post_group: postGroup,
            title: null,
            description: null,
            parent_post_id: null,
            release_id: null,
            release_url: null,
            settings: JSON.stringify(baseSettings),
            image: globalImageColumn,
            interval_in_days: intervalDays,
            error: null,
            deleted_at: null,
            created_by_user_id: createdByUserId,
            note: reviewNote,
            is_agent_edited: reviewIsAgentEdited,
            is_reviewed: reviewIsReviewed,
        };

        let toInsert: SocialPostInsert[];
        if (publishIntegrationIds.length === 0) {
            toInsert = [{ ...baseRow, integration_id: null }];
        } else {
            toInsert = publishIntegrationIds.map((integrationId) => {
                const rowMedia = mediaByIntegrationId?.[integrationId] ?? media;
                return {
                    ...baseRow,
                    integration_id: integrationId,
                    content:
                        bodiesByIntegrationId && typeof bodiesByIntegrationId[integrationId] === "string"
                            ? bodiesByIntegrationId[integrationId]!
                            : baseRow.content,
                    image: serializeImageColumn(rowMedia),
                    settings: JSON.stringify({
                        ...baseSettings,
                        providerSettings: providerSettingsByIntegrationId?.[integrationId] ?? null,
                    }),
                };
            });
        }

        if (state === "QUEUE") {
            await this.subscriptionGuard?.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                authUserId: authUserId ?? undefined,
                publicUserId: publicUserId ?? undefined,
                delta: toInsert.length,
            });
        }

        return { postGroup, toInsert, tagIds };
    }

    async createPost(input: CreatePostInput): Promise<{
        postGroup: string;
        posts: SocialPostLike[];
    }> {
        const postGroup = this.postsRepository.newPostGroup();
        const { toInsert, tagIds } = await this.buildPostGroupInsert({
            ...input,
            postGroup,
            skipMembershipCheck: false,
            reviewFields: { note: null, isAgentEdited: false, isReviewed: false },
        });
        const inserted = await this.postsRepository.insertPostGroup(toInsert);
        await this.postsRepository.linkTagsToPosts(inserted.map((p) => p.id), tagIds);
        await this.persistThreadRepliesFromProviderSettings({
            organizationId: input.organizationId,
            authUserId: input.authUserId,
            posts: inserted,
            providerSettingsByIntegrationId: input.providerSettingsByIntegrationId ?? null,
        });
        const out = { postGroup, posts: inserted };
        // Await enqueue: on Vercel, `void` background work can be frozen before Redis add completes.
        await this.maybeEnqueueScheduledSocialPostOrchestration(input.organizationId, out.posts, input.status);
        await this._invalidatePostMutationCaches({
            organizationId: input.organizationId,
            postGroup,
            postIds: inserted.map((p) => p.id),
        });
        return out;
    }

    /**
     * Programmatic `{api.prefix}/public/posts` create endpoint (org API key auth).
     * Caller is scoped to organization by API key; membership checks are skipped.
     */
    async createPostProgrammatic(input: CreatePostProgrammaticInput): Promise<{
        postGroup: string;
        posts: SocialPostLike[];
    }> {
        const postGroup = this.postsRepository.newPostGroup();
        const { toInsert, tagIds } = await this.buildPostGroupInsert({
            ...input,
            postGroup,
            skipMembershipCheck: true,
            publicUserId: input.publicUserId ?? null,
            reviewFields: {
                note: input.note ?? null,
                isAgentEdited: input.isAgent !== false,
                isReviewed: false,
            },
        });
        const inserted = await this.postsRepository.insertPostGroup(toInsert);
        await this.postsRepository.linkTagsToPosts(inserted.map((p) => p.id), tagIds);
        // Thread replies still persist (created_by_user_id stays null).
        await this.persistThreadRepliesFromProviderSettings({
            organizationId: input.organizationId,
            authUserId: null,
            posts: inserted,
            providerSettingsByIntegrationId: input.providerSettingsByIntegrationId ?? null,
        });
        const out = { postGroup, posts: inserted };
        await this.maybeEnqueueScheduledSocialPostOrchestration(input.organizationId, out.posts, input.status);
        await this._invalidatePostMutationCaches({
            organizationId: input.organizationId,
            postGroup,
            postIds: inserted.map((p) => p.id),
        });
        return out;
    }

    async listPostsForCalendar({
        organizationId,
        authUserId,
        startIso,
        endIso,
        integrationIds,
    }: {
        organizationId: string;
        authUserId: string;
        startIso: string;
        endIso: string;
        integrationIds?: string[] | null;
    }): Promise<SocialPostLike[]> {
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const start = new Date(startIso);
        const end = new Date(endIso);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            throw new AppError("Invalid date range", 400);
        }
        if (start.getTime() > end.getTime()) {
            throw new AppError("Start must be before end", 400);
        }

        const startIsoNorm = start.toISOString();
        const endIsoNorm = end.toISOString();
        const integrationIdsNorm = integrationIds ?? null;

        const cacheKey = calendarPostsCacheKey({
            organizationId,
            startIso: startIsoNorm,
            endIso: endIsoNorm,
            integrationIds: integrationIdsNorm,
        });

        const factory = async (): Promise<SocialPostLike[]> => {
            const rows = await this.postsRepository.listPostsForCalendar({
                organizationId,
                startIso: startIsoNorm,
                endIso: endIsoNorm,
                integrationIds: integrationIdsNorm,
            });
            return expandRecurringPostsForCalendarRange(rows, startIsoNorm, endIsoNorm);
        };

        if (this.cache) {
            return this.cache.getOrSet(cacheKey, factory, POSTS_CACHE_TTL_SEC);
        }
        return factory();
    }

    /**
     * Programmatic calendar list (org API key auth).
     * Matches `listPostsForCalendar` behavior but skips membership checks.
     */
    async listPostsForCalendarProgrammatic(params: {
        organizationId: string;
        startIso: string;
        endIso: string;
        integrationIds?: string[] | null;
        /** When set, narrows to integrations whose `customer_id` matches this `integration_customers.id`. */
        customerGroupId?: string | null;
    }): Promise<SocialPostLike[]> {
        const { organizationId, startIso, endIso, customerGroupId } = params;
        let integrationIds: string[] | null | undefined = params.integrationIds ?? null;

        const start = new Date(startIso);
        const end = new Date(endIso);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            throw new AppError("Invalid date range", 400);
        }
        if (start.getTime() > end.getTime()) {
            throw new AppError("Start must be before end", 400);
        }

        if (customerGroupId) {
            const idsForCustomer = await this.listIntegrationIdsForCustomerGroup(organizationId, customerGroupId);
            if (idsForCustomer.length === 0) {
                return [];
            }
            if (integrationIds && integrationIds.length > 0) {
                const allowed = new Set(idsForCustomer);
                integrationIds = integrationIds.filter((id) => allowed.has(id));
                if (integrationIds.length === 0) {
                    return [];
                }
            } else {
                integrationIds = idsForCustomer;
            }
        }

        const startIsoNorm = start.toISOString();
        const endIsoNorm = end.toISOString();
        const integrationIdsNorm = integrationIds ?? null;

        const cacheKey = calendarPostsCacheKey({
            organizationId,
            startIso: startIsoNorm,
            endIso: endIsoNorm,
            integrationIds: integrationIdsNorm,
        });

        const factory = async (): Promise<SocialPostLike[]> => {
            const rows = await this.postsRepository.listPostsForCalendar({
                organizationId,
                startIso: startIsoNorm,
                endIso: endIsoNorm,
                integrationIds: integrationIdsNorm,
            });
            return expandRecurringPostsForCalendarRange(rows, startIsoNorm, endIsoNorm);
        };

        if (this.cache) {
            return this.cache.getOrSet(cacheKey, factory, POSTS_CACHE_TTL_SEC);
        }
        return factory();
    }

    /** Active + soft-deleted integrations referenced by post rows (kanban/calendar channel labels). */
    async integrationLookupForPostRows(
        organizationId: string,
        rows: SocialPostLike[]
    ): Promise<Map<string, IntegrationLike>> {
        const ids = [
            ...new Set(
                rows
                    .map((r) => r.integration_id)
                    .filter((id): id is string => typeof id === "string" && Boolean(id))
            ),
        ];
        if (ids.length === 0) return new Map();

        const active = await this.integrationService.listByOrganization(organizationId);
        const byId = new Map(active.map((i) => [i.id, i]));
        for (const id of ids) {
            if (byId.has(id)) continue;
            const deleted = await this.integrationService.getByIdIncludeDeleted(organizationId, id);
            if (deleted) byId.set(id, deleted);
        }
        return byId;
    }

    async toPostDtosWithChannelMetadata(
        organizationId: string,
        rows: SocialPostLike[]
    ): Promise<SocialPostDTO[]> {
        const integrationById = await this.integrationLookupForPostRows(organizationId, rows);
        const tagNamesByPostId = await this.postsRepository.listTagNamesByPostIds(rows.map((r) => r.id));
        return PostDTOMapper.toDTOCollection(rows, integrationById).map((dto) => ({
            ...dto,
            tagNames: tagNamesByPostId.get(dto.id) ?? [],
        }));
    }

    /**
     * Load post-group details for edit mode (JWT session).
     */
    async getPostGroup(postGroup: string, authUserId: string): Promise<PostGroupDetails> {
        const rows = await this.postsRepository.listPostsByGroup(postGroup);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }

        const organizationId = rows[0]!.organization_id;
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const cacheKey = `${CACHE_KEYS.POSTS_GROUP}:${postGroup}`;
        const factory = async (): Promise<PostGroupDetails> => this.buildPostGroupDetails(postGroup, rows);

        if (this.cache) {
            return this.cache.getOrSet(cacheKey, factory, POSTS_CACHE_TTL_SEC);
        }
        return factory();
    }

    /**
     * Same payload as {@link getPostGroup} when the workspace is already proven by API key scope
     * (used by programmatic status flip — there is no `GET /public/posts/group/*`).
     */
    private async loadPostGroupDetailsForOrganization(postGroup: string, organizationId: string): Promise<PostGroupDetails> {
        const rows = await this.postsRepository.listPostsByGroup(postGroup);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }
        if (rows[0]!.organization_id !== organizationId) {
            throw new AppError("Post group does not belong to that workspace", 400);
        }
        const cacheKey = `${CACHE_KEYS.POSTS_GROUP}:${postGroup}`;
        const factory = async (): Promise<PostGroupDetails> => this.buildPostGroupDetails(postGroup, rows);
        if (this.cache) {
            return this.cache.getOrSet(cacheKey, factory, POSTS_CACHE_TTL_SEC);
        }
        return factory();
    }

    /**
     * Programmatic draft ↔ scheduled flip (`PUT {api.prefix}/public/posts/:postId/status`).
     * Loads the post group via the row id and reapplies the same payload with a new `status`
     * (no public `GET/PUT /public/posts/group/*` — full group edits stay session/UI only).
     */
    async flipPostGroupStatusByPostIdProgrammatic(
        postId: string,
        organizationId: string,
        status: "draft" | "scheduled",
        publicUserId?: string | null
    ): Promise<{ postGroup: string; posts: SocialPostLike[] }> {
        return await this.flipPostGroupStatusByPostId({
            postId,
            organizationId,
            status,
            authUserId: null,
            publicUserId: publicUserId ?? null,
            skipMembershipCheck: true,
        });
    }

    /**
     * Session/UI draft ↔ scheduled flip (`PUT {api.prefix}/posts/:postId/status`).
     * Same behavior as programmatic flip: keeps stored publish time, toggles draft vs queue.
     */
    async flipPostGroupStatusByPostId(input: {
        postId: string;
        organizationId: string;
        status: "draft" | "scheduled";
        authUserId: string | null;
        /** Token owner `public.users.id` when called via programmatic/MCP (no auth UUID). */
        publicUserId?: string | null;
        skipMembershipCheck: boolean;
    }): Promise<{ postGroup: string; posts: SocialPostLike[] }> {
        const post = await this.postsRepository.getPostById(input.postId);
        if (!post || post.organization_id !== input.organizationId) {
            throw new AppError("Post not found", 404);
        }

        const rows = await this.postsRepository.listPostsByGroup(post.post_group);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }

        const targetState: PostStateDb = input.status === "draft" ? "DRAFT" : "QUEUE";
        if (rows.every((r) => r.state === targetState)) {
            return { postGroup: post.post_group, posts: rows };
        }

        if (rows.some((r) => r.state === "PUBLISHED" || r.state === "ERROR")) {
            throw new AppError("Cannot change status of a published or failed post", 400);
        }

        const publishDateRaw = rows[0]!.publish_date;
        if (Number.isNaN(new Date(publishDateRaw).getTime())) {
            throw new AppError("Invalid schedule time", 400);
        }

        if (input.status === "scheduled") {
            const hasChannel = rows.some((r) => r.integration_id != null);
            if (!hasChannel) {
                throw new AppError("Select at least one channel to schedule", 400);
            }
            const channelIds = [
                ...new Set(
                    rows
                        .map((r) => r.integration_id)
                        .filter((id): id is string => typeof id === "string" && Boolean(id))
                ),
            ];
            if (channelIds.length > 0) {
                const integrations = await this.integrationService.listByOrganization(input.organizationId);
                this.assertIntegrationsNotDisabled(integrations, channelIds);
            }
            const taken = await this.postsRepository.hasQueueSlotTakenExcludingPostGroup(
                input.organizationId,
                publishDateRaw,
                post.post_group
            );
            if (taken) {
                throw new AppError("That time slot is already taken; pick another.", 409);
            }
            const draftRows = rows.filter((r) => r.state === "DRAFT" && r.deleted_at == null);
            if (draftRows.length > 0) {
                await this.subscriptionGuard?.assert(SubscriptionSection.POSTS_PER_MONTH, {
                    scope: "workspaceWithDelta",
                    organizationId: input.organizationId,
                    authUserId: input.authUserId ?? undefined,
                    publicUserId: input.publicUserId ?? undefined,
                    delta: draftRows.length,
                });
            }
        }

        let updated = await this.postsRepository.updatePostGroupState(
            post.post_group,
            input.organizationId,
            targetState
        );
        // Session/kanban flips are human approval actions — clear the AI flag (CLI/public API flip keeps it).
        if (input.authUserId && !input.skipMembershipCheck) {
            updated = await this.postsRepository.updatePostGroupReviewFields(post.post_group, input.organizationId, {
                isAgentEdited: false,
            });
        }
        await this.maybeEnqueueScheduledSocialPostOrchestration(input.organizationId, updated, input.status);
        await this._invalidatePostMutationCaches({
            organizationId: input.organizationId,
            postGroup: post.post_group,
            postIds: updated.map((p) => p.id),
        });
        return { postGroup: post.post_group, posts: updated };
    }

    /**
     * Session/UI publish-now (`PUT {api.prefix}/posts/:postId/publish-now`).
     * Sets publish time to now, moves the group to queue, and enqueues orchestration.
     */
    async publishPostGroupNowByPostId(input: {
        postId: string;
        organizationId: string;
        authUserId: string | null;
        /** Token owner `public.users.id` when called via programmatic/MCP (no auth UUID). */
        publicUserId?: string | null;
        skipMembershipCheck: boolean;
    }): Promise<{ postGroup: string; posts: SocialPostLike[] }> {
        const post = await this.postsRepository.getPostById(input.postId);
        if (!post || post.organization_id !== input.organizationId) {
            throw new AppError("Post not found", 404);
        }

        const rows = await this.postsRepository.listPostsByGroup(post.post_group);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }

        if (rows.some((r) => r.state === "PUBLISHED" || r.state === "ERROR")) {
            throw new AppError("Cannot publish now for a published or failed post", 400);
        }

        const hasChannel = rows.some((r) => r.integration_id != null);
        if (!hasChannel) {
            throw new AppError("Select at least one channel to schedule", 400);
        }
        const channelIds = [
            ...new Set(
                rows
                    .map((r) => r.integration_id)
                    .filter((id): id is string => typeof id === "string" && Boolean(id))
            ),
        ];
        if (channelIds.length > 0) {
            const integrations = await this.integrationService.listByOrganization(input.organizationId);
            this.assertIntegrationsNotDisabled(integrations, channelIds);
        }

        const publishIso = new Date().toISOString();
        const taken = await this.postsRepository.hasQueueSlotTakenExcludingPostGroup(
            input.organizationId,
            publishIso,
            post.post_group
        );
        if (taken) {
            throw new AppError("That time slot is already taken; pick another.", 409);
        }

        const draftRows = rows.filter((r) => r.state === "DRAFT" && r.deleted_at == null);
        if (draftRows.length > 0) {
            await this.subscriptionGuard?.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId: input.organizationId,
                authUserId: input.authUserId ?? undefined,
                publicUserId: input.publicUserId ?? undefined,
                delta: draftRows.length,
            });
        }

        let updated = await this.postsRepository.updatePostGroupPublishSchedule(post.post_group, input.organizationId, {
            publishDateIso: publishIso,
            state: "QUEUE",
        });
        if (input.authUserId && !input.skipMembershipCheck) {
            updated = await this.postsRepository.updatePostGroupReviewFields(post.post_group, input.organizationId, {
                isAgentEdited: false,
            });
        }
        await this.maybeEnqueueScheduledSocialPostOrchestration(input.organizationId, updated, "scheduled");
        await this._invalidatePostMutationCaches({
            organizationId: input.organizationId,
            postGroup: post.post_group,
            postIds: updated.map((p) => p.id),
        });
        return { postGroup: post.post_group, posts: updated };
    }

    /**
     * Programmatic reschedule (`PUT {api.prefix}/public/posts/:postId/reschedule`).
     * Loads the post group via the row id (no public group GET/PUT).
     */
    async reschedulePostGroupByPostIdProgrammatic(
        postId: string,
        organizationId: string,
        publishDateIso: string,
        action: "update" | "schedule",
        republish?: boolean,
        publicUserId?: string | null
    ): Promise<{ postGroup: string; posts: SocialPostLike[] }> {
        return await this.reschedulePostGroupByPostId({
            postId,
            organizationId,
            publishDateIso,
            action,
            republish,
            authUserId: null,
            publicUserId: publicUserId ?? null,
            skipMembershipCheck: true,
        });
    }

    /**
     * Session/UI and programmatic reschedule (`PUT …/posts/:postId/reschedule`).
     * `update` moves publish time only; `schedule` re-queues (or keeps all-draft) and clears publish results.
     */
    async reschedulePostGroupByPostId(input: {
        postId: string;
        organizationId: string;
        publishDateIso: string;
        action: "update" | "schedule";
        republish?: boolean;
        authUserId: string | null;
        /** Token owner `public.users.id` when called via programmatic/MCP (no auth UUID). */
        publicUserId?: string | null;
        skipMembershipCheck: boolean;
    }): Promise<{ postGroup: string; posts: SocialPostLike[] }> {
        const post = await this.postsRepository.getPostById(input.postId);
        if (!post || post.organization_id !== input.organizationId) {
            throw new AppError("Post not found", 404);
        }

        const rows = await this.postsRepository.listPostsByGroup(post.post_group);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }

        if (rows.some((r) => r.state === "ERROR")) {
            throw new AppError("Cannot reschedule a failed post", 400);
        }

        const scheduledDate = new Date(input.publishDateIso);
        if (Number.isNaN(scheduledDate.getTime())) {
            throw new AppError("Invalid schedule time", 400);
        }
        const publishIso = scheduledDate.toISOString();

        const currentPublishMs = new Date(rows[0]!.publish_date).getTime();
        const nextPublishMs = scheduledDate.getTime();
        if (!Number.isNaN(currentPublishMs) && currentPublishMs === nextPublishMs) {
            return { postGroup: post.post_group, posts: rows };
        }

        const hasPublished = rows.some((r) => r.state === "PUBLISHED");
        const allDraft = rows.every((r) => r.state === "DRAFT");

        if (input.action === "schedule" && hasPublished && !input.republish) {
            throw new AppError("Republish is required to reschedule a published post", 400);
        }

        const nowMs = Date.now();
        if (input.action === "schedule" && nextPublishMs <= nowMs) {
            throw new AppError("Schedule time must be in the future", 400);
        }
        if (input.action === "update" && !hasPublished && nextPublishMs < nowMs) {
            throw new AppError("Schedule time must be in the future", 400);
        }

        const scheduleTargetState: PostStateDb = allDraft ? "DRAFT" : "QUEUE";
        const willOccupyQueueSlot =
            input.action === "schedule"
                ? scheduleTargetState === "QUEUE"
                : rows.some((r) => r.state === "QUEUE");

        if (willOccupyQueueSlot) {
            const hasChannel = rows.some((r) => r.integration_id != null);
            if (!hasChannel) {
                throw new AppError("Select at least one channel to schedule", 400);
            }
            const channelIds = [
                ...new Set(
                    rows
                        .map((r) => r.integration_id)
                        .filter((id): id is string => typeof id === "string" && Boolean(id))
                ),
            ];
            if (channelIds.length > 0) {
                const integrations = await this.integrationService.listByOrganization(input.organizationId);
                this.assertIntegrationsNotDisabled(integrations, channelIds);
            }
            const taken = await this.postsRepository.hasQueueSlotTakenExcludingPostGroup(
                input.organizationId,
                publishIso,
                post.post_group
            );
            if (taken) {
                throw new AppError("That time slot is already taken; pick another.", 409);
            }
        }

        if (input.action === "schedule" && scheduleTargetState === "QUEUE") {
            const draftRows = rows.filter((r) => r.state === "DRAFT" && r.deleted_at == null);
            if (draftRows.length > 0) {
                await this.subscriptionGuard?.assert(SubscriptionSection.POSTS_PER_MONTH, {
                    scope: "workspaceWithDelta",
                    organizationId: input.organizationId,
                    authUserId: input.authUserId ?? undefined,
                    publicUserId: input.publicUserId ?? undefined,
                    delta: draftRows.length,
                });
            }
        }

        let updated = await this.postsRepository.reschedulePostGroup(post.post_group, input.organizationId, {
            publishDateIso: publishIso,
            action: input.action,
            scheduleTargetState: input.action === "schedule" ? scheduleTargetState : undefined,
        });

        if (input.authUserId && !input.skipMembershipCheck) {
            updated = await this.postsRepository.updatePostGroupReviewFields(post.post_group, input.organizationId, {
                isAgentEdited: false,
            });
        }

        const enqueueStatus =
            updated.some((r) => r.state === "QUEUE") && nextPublishMs > nowMs ? "scheduled" : "draft";
        await this.maybeEnqueueScheduledSocialPostOrchestration(input.organizationId, updated, enqueueStatus);
        await this._invalidatePostMutationCaches({
            organizationId: input.organizationId,
            postGroup: post.post_group,
            postIds: updated.map((p) => p.id),
        });
        return { postGroup: post.post_group, posts: updated };
    }

    private async buildPostGroupDetails(postGroup: string, rows: SocialPostLike[]): Promise<PostGroupDetails> {
        const organizationId = rows[0]!.organization_id;

        const { isGlobal, repeatInterval } = parsePostSettingsJson(rows[0]!.settings);
        const publishDateIso = rows[0]!.publish_date;
        const status: "draft" | "scheduled" = rows.every((r) => r.state === "DRAFT") ? "draft" : "scheduled";

        const integrationIds = rows.map((r) => r.integration_id).filter((x): x is string => Boolean(x));

        // Best-effort global body: if global editing was used, all bodies are the same.
        // If custom mode, choose the first integration's body as a baseline.
        const body = rows.find((r) => r.integration_id != null)?.content ?? rows[0]!.content ?? "";
        const bodiesByIntegrationId: Record<string, string> = {};
        for (const r of rows) {
            if (!r.integration_id) continue;
            bodiesByIntegrationId[r.integration_id] = r.content ?? "";
        }

        const mediaByIntegrationId: Record<string, PostMediaItemInput[]> = {};
        for (const r of rows) {
            if (!r.integration_id) continue;
            mediaByIntegrationId[r.integration_id] = parsePostImageColumn(r.image);
        }

        const media = parsePostImageColumn(rows[0]!.image);
        const tags = await this.postsRepository.listTagsForPostIds(rows.map((r) => r.id));
        const tagNames = tags.map((t) => t.name).filter(Boolean);

        const providerSettingsByIntegrationId: Record<string, Record<string, unknown>> = {};
        for (const r of rows) {
            if (!r.integration_id) continue;
            const parsed = this.parsePostRowProviderSettings(r.settings);
            const merged = await this.augmentComposerProviderSettingsFromDb(r.id, organizationId, r.integration_id, parsed);
            if (merged && typeof merged === "object" && Object.keys(merged).length > 0) {
                providerSettingsByIntegrationId[r.integration_id] = merged;
            }
        }

        return {
            postGroup,
            organizationId,
            isGlobal,
            repeatInterval,
            publishDateIso,
            status,
            integrationIds,
            body,
            bodiesByIntegrationId,
            media,
            mediaByIntegrationId,
            tagNames,
            postIds: rows.map((r) => r.id),
            ...(Object.keys(providerSettingsByIntegrationId).length > 0 ? { providerSettingsByIntegrationId } : {}),
        };
    }

    private parsePostRowProviderSettings(settings: string | null): Record<string, unknown> | null {
        if (!settings?.trim()) return null;
        try {
            const o = JSON.parse(settings) as { providerSettings?: unknown };
            if (!o || typeof o !== "object") return null;
            const ps = o.providerSettings;
            if (!ps || typeof ps !== "object") return null;
            return { ...(ps as Record<string, unknown>) };
        } catch {
            return null;
        }
    }

    /** Prefer DB-backed thread replies when editing (published QUEUE→PUBLISHED rows stay in sync). */
    private async augmentComposerProviderSettingsFromDb(
        postId: string,
        organizationId: string,
        integrationId: string | null,
        base: Record<string, unknown> | null
    ): Promise<Record<string, unknown>> {
        const merged: Record<string, unknown> =
            base && typeof base === "object" ? { ...base } : {};
        let dbRows: PostThreadReplyLike[] = [];
        try {
            dbRows = await this.postsRepository.listThreadRepliesByPostId(postId);
        } catch {
            return merged;
        }
        if (!dbRows.length) return merged;

        let providerIdentifier: string | null = null;
        if (integrationId) {
            const int = await this.integrationService.getById(organizationId, integrationId);
            providerIdentifier = int?.provider_identifier ?? null;
        }
        const bucket = replyChainBucketForProvider(providerIdentifier);
        const prev =
            merged[bucket] && typeof merged[bucket] === "object" && !Array.isArray(merged[bucket])
                ? { ...(merged[bucket] as Record<string, unknown>) }
                : {};
        prev.replies = dbRows.map((r) => ({
            id: r.id,
            message: r.content ?? "",
            delaySeconds: Math.max(0, Math.floor(Number(r.delay_seconds) || 0)),
        }));
        merged[bucket] = prev;
        return merged;
    }

    /**
     * Debug endpoint to export a post group's raw rows + derived group details.
     * Intended for support/debugging; not a stable public contract.
     */
    async debugExportPostGroup(
        postGroup: string,
        authUserId: string
    ): Promise<{
        postGroup: string;
        organizationId: string;
        group: PostGroupDetails;
        posts: SocialPostLike[];
    }> {
        const rows = await this.postsRepository.listPostsByGroup(postGroup);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }
        const organizationId = rows[0]!.organization_id;
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const group = await this.getPostGroup(postGroup, authUserId);
        return {
            postGroup,
            organizationId,
            group,
            posts: rows,
        };
    }

    async getPostPreview(
        postId: string,
        share: string | null,
        authUserId?: string
    ): Promise<{
        id: string;
        postGroup: string;
        organizationId: string;
        publishDateIso: string;
        content: string;
        media: PostMediaItemInput[];
        /** Set when the post row is tied to an integration (channel). */
        socialPlatformLabel: string | null;
        integrationId: string | null;
        /** Lowercase provider id from `integrations.provider_identifier` (e.g. `threads`, `instagram`). */
        providerIdentifier: string | null;
        channelName: string | null;
        channelPictureUrl: string | null;
        /** Scheduled thread follow-ups (`post_thread_replies` or legacy `settings` JSON). */
        threadReplies: { id: string; message: string; delaySeconds: number }[];
        /** Threads-style finisher when enabled in composer settings. */
        threadFinisher: { enabled: boolean; message: string } | null;
        /** Threads same-account delayed engagement plug (`threads.internalEngagementPlug`) when enabled. */
        delayedEngagementReply: { message: string; delaySeconds: number } | null;
        /** Workspace plan allows share-link UI (copy link) on `/p/:postId`. */
        sharePostPreviewEnabled: boolean;
        /** Signed-in viewer may post collaboration comments (workspace + account plan). */
        collaborationCommentsEnabled: boolean;
        /** Composer provider settings for the post's channel (`settings.providerSettings`). */
        providerSettings?: Record<string, unknown>;
    }> {
        if (share !== "true") {
            throw new AppError("Forbidden", 403);
        }

        const cacheKey = `${CACHE_KEYS.POSTS_PREVIEW}:${postId}`;
        const factory = async (): Promise<{
            id: string;
            postGroup: string;
            organizationId: string;
            publishDateIso: string;
            content: string;
            media: PostMediaItemInput[];
            socialPlatformLabel: string | null;
            integrationId: string | null;
            providerIdentifier: string | null;
            channelName: string | null;
            channelPictureUrl: string | null;
            threadReplies: { id: string; message: string; delaySeconds: number }[];
            threadFinisher: { enabled: boolean; message: string } | null;
            delayedEngagementReply: { message: string; delaySeconds: number } | null;
            providerSettings?: Record<string, unknown>;
        }> => {
            const row = await this.postsRepository.getPostById(postId);
            if (!row) {
                throw new AppError("Post not found", 404);
            }

            const media = parsePostImageColumn(row.image ?? null);

            let socialPlatformLabel: string | null = null;
            const integrationId: string | null = row.integration_id;
            let providerIdentifier: string | null = null;
            let channelName: string | null = null;
            let channelPictureUrl: string | null = null;
            if (row.integration_id) {
                const integration = await this.integrationService.getById(row.organization_id, row.integration_id);
                providerIdentifier = (integration?.provider_identifier ?? "").trim().toLowerCase() || null;
                channelName = integration?.name?.trim() ? integration.name.trim() : null;
                channelPictureUrl = integration?.picture?.trim() ? integration.picture.trim() : null;
                socialPlatformLabel = socialPlatformLabelFromProviderIdentifier(
                    this.integrationManager,
                    integration?.provider_identifier
                );
            }

            const fromSettings = parseProviderThreadsPreviewFromPostSettings(row.settings ?? null);
            const threadFinisher = fromSettings.finisher;
            const delayedEngagementReply = fromSettings.delayedEngagementReply;

            let threadReplies: { id: string; message: string; delaySeconds: number }[] = [];
            try {
                const dbReplies = await this.postsRepository.listThreadRepliesByPostId(postId);
                if (dbReplies.length > 0) {
                    threadReplies = dbReplies.map((r) => ({
                        id: r.id,
                        message: r.content ?? "",
                        delaySeconds: Math.max(0, Math.floor(Number(r.delay_seconds) || 0)),
                    }));
                }
            } catch {
                threadReplies = [];
            }

            if (threadReplies.length === 0) {
                const chain = extractFollowUpRepliesFromPostSettingsColumn(row.settings ?? null, providerIdentifier);
                if (chain.length > 0) {
                    threadReplies = chain.map((r, i) => ({
                        id: r.id || `settings-${i}`,
                        message: r.message,
                        delaySeconds: r.delaySeconds,
                    }));
                } else if (fromSettings.replies.length > 0) {
                    threadReplies = fromSettings.replies.map((r, i) => ({
                        id: `settings-${i}`,
                        message: r.content,
                        delaySeconds: r.delaySeconds,
                    }));
                }
            }

            let providerSettings: Record<string, unknown> | undefined;
            if (row.integration_id) {
                const parsed = this.parsePostRowProviderSettings(row.settings);
                const merged = await this.augmentComposerProviderSettingsFromDb(
                    postId,
                    row.organization_id,
                    row.integration_id,
                    parsed
                );
                if (merged && typeof merged === "object" && Object.keys(merged).length > 0) {
                    providerSettings = merged;
                }
            }

            return {
                id: row.id,
                postGroup: row.post_group,
                organizationId: row.organization_id,
                publishDateIso: row.publish_date,
                content: row.content ?? "",
                media,
                socialPlatformLabel,
                integrationId,
                providerIdentifier,
                channelName,
                channelPictureUrl,
                threadReplies,
                threadFinisher,
                delayedEngagementReply,
                ...(providerSettings ? { providerSettings } : {}),
            };
        };

        const resolvePreviewPlanFlags = async (organizationId: string) => {
            if (!this.subscriptionGuard) {
                return { sharePostPreviewEnabled: true, collaborationCommentsEnabled: false };
            }
            const sharePostPreviewEnabled =
                await this.subscriptionGuard.isSharePostPreviewEnabledForOrganization(organizationId);
            const collaborationCommentsEnabled =
                authUserId?.trim() && sharePostPreviewEnabled
                    ? await this.subscriptionGuard.isCollaborationCommentsEnabledForOrganization(
                          organizationId,
                          authUserId
                      )
                    : false;
            return { sharePostPreviewEnabled, collaborationCommentsEnabled };
        };

        if (this.cache) {
            const cached = await this.cache.getOrSet(cacheKey, factory, POSTS_CACHE_TTL_SEC);
            const flags = await resolvePreviewPlanFlags(cached.organizationId);
            return { ...cached, ...flags };
        }
        const preview = await factory();
        const flags = await resolvePreviewPlanFlags(preview.organizationId);
        return { ...preview, ...flags };
    }

    /** Public `GET /public/posts/:postId/comments` — no API key; comments keyed by post id only. */
    async getPublicComments(postId: string): Promise<PostCommentLike[]> {
        return this.postsRepository.listCommentsByPostId(postId);
    }

    /** Workspace `POST /posts/:postId/comments` — authenticated composer comment on a post row. */
    async createComposerComment(params: {
        organizationId: string;
        authUserId: string;
        postId: string;
        comment: string;
    }): Promise<PostCommentLike> {
        const { organizationId, authUserId, postId, comment } = params;

        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);
        await this.subscriptionGuard?.assert(SubscriptionSection.SHARE_POST_PREVIEW, {
            scope: "workspace",
            organizationId,
            authUserId,
        });

        const trimmed = comment.trim();
        if (!trimmed.length) {
            throw new AppError("Comment is required", 400);
        }

        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }

        const { userId } = await this.organizationRepository.findUserIdByAuthId(authUserId);
        if (!userId) {
            throw new AppError("User not found", 400);
        }

        const row = await this.postsRepository.insertComposerComment({
            organizationId,
            postId,
            userId,
            content: trimmed,
        });

        await this._invalidatePostPreviewCaches([postId]);

        return row;
    }

    /**
     * Loads platform-native insights for one published post (`posts.release_id`).
     * Returns `{ missing: true }` when the worker could not map the live network object (`release_id === "missing"`).
     */
    async checkPostAnalytics(params: {
        authUserId: string;
        organizationId: string;
        postId: string;
        dateWindowDays: number;
    }): Promise<AnalyticsData[] | { missing: true }> {
        const { authUserId, organizationId, postId, dateWindowDays } = params;

        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }

        return this.loadPostAnalyticsForRow({
            organizationId,
            postId,
            dateWindowDays,
            post,
        });
    }

    private async loadPostAnalyticsForRow(params: {
        organizationId: string;
        postId: string;
        dateWindowDays: number;
        post: SocialPostLike;
    }): Promise<AnalyticsData[] | { missing: true }> {
        const { organizationId, postId, dateWindowDays, post } = params;

        if (!post.release_id) {
            return [];
        }
        if (post.release_id === "missing") {
            return { missing: true };
        }
        if (!post.integration_id) {
            return [];
        }

        const integrationRow = await this.integrationService.getById(organizationId, post.integration_id);
        if (!integrationRow || (integrationRow.type ?? "").toLowerCase() !== "social") {
            return [];
        }

        const provider = this.integrationManager.getSocialIntegration(integrationRow.provider_identifier);
        if (!provider?.postAnalytics) {
            return [];
        }
        const postAnalyticsFn = provider.postAnalytics;

        const cacheKeyId = `post:${postId}`;
        const cached = await this.integrationService.getCachedIntegrationPayload(
            organizationId,
            cacheKeyId,
            String(dateWindowDays)
        );
        if (cached != null && cached.length > 0) {
            return cached as AnalyticsData[];
        }

        const runPostAnalytics = async (forceRefresh: boolean): Promise<AnalyticsData[]> => {
            const row = await this.ensureFreshSocialToken(integrationRow, organizationId, {
                force: forceRefresh,
                provider,
            });
            if (!row) {
                throw new AppError(
                    "Channel connection expired. Reconnect the channel in Integrations and try again.",
                    503
                );
            }
            return postAnalyticsFn(row.internal_id, row.token, post.release_id!, dateWindowDays);
        };

        let data: AnalyticsData[];
        try {
            try {
                data = await runPostAnalytics(false);
            } catch (e) {
                if (e instanceof ProviderAccessTokenExpiredError) {
                    data = await runPostAnalytics(true);
                } else {
                    throw e;
                }
            }
        } catch (e) {
            if (e instanceof AppError) {
                throw e;
            }
            const message =
                e instanceof Error && e.message.trim() ? e.message.trim() : "Failed to load post analytics.";
            throw new AppError(message, 502);
        }

        if (data.length > 0) {
            await this.integrationService.setCachedIntegrationPayload(
                organizationId,
                cacheKeyId,
                String(dateWindowDays),
                data as unknown[],
                POST_ANALYTICS_CACHE_TTL_SEC
            );
        }
        return data;
    }

    /** Candidate thumbnails when analytics cannot map until the user picks the matching published asset. */
    async getMissingPublishCandidates(params: {
        authUserId: string;
        organizationId: string;
        postId: string;
    }): Promise<{ id: string; url: string }[]> {
        const { authUserId, organizationId, postId } = params;

        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }
        if (!post.integration_id || post.release_id !== "missing") {
            return [];
        }

        const integrationRow = await this.integrationService.getById(organizationId, post.integration_id);
        if (!integrationRow) {
            return [];
        }

        const provider = this.integrationManager.getSocialIntegration(integrationRow.provider_identifier);
        if (!provider?.missing) {
            return [];
        }
        const missingFn = provider.missing;

        const runMissing = async (forceRefresh: boolean): Promise<{ id: string; url: string }[]> => {
            const row = await this.ensureFreshSocialToken(integrationRow, organizationId, {
                force: forceRefresh,
                provider,
            });
            if (!row) {
                return [];
            }
            return missingFn(row.internal_id, row.token);
        };

        try {
            return await runMissing(false);
        } catch (e) {
            if (e instanceof ProviderAccessTokenExpiredError) {
                try {
                    return await runMissing(true);
                } catch {
                    return [];
                }
            }
            return [];
        }
    }

    async updatePostReleaseId(params: {
        authUserId: string;
        organizationId: string;
        postId: string;
        releaseId: string;
    }): Promise<{ id: string; releaseId: string }> {
        const { authUserId, organizationId, postId, releaseId } = params;

        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }

        const trimmed = releaseId.trim();
        if (!trimmed.length) {
            throw new AppError("releaseId is required", 400);
        }

        const updated = await this.postsRepository.updateReleaseIdIfMissing(postId, organizationId, trimmed);
        if (!updated) {
            throw new AppError("Post cannot be linked", 400);
        }

        await this._invalidatePostAnalyticsCaches(organizationId, postId);

        await this._invalidatePostMutationCaches({
            organizationId,
            postGroup: post.post_group,
            postIds: [postId],
        });

        return { id: postId, releaseId: trimmed };
    }

    async getMemberBrowserHandoff(params: {
        authUserId: string;
        organizationId: string;
        postId: string;
    }): Promise<{ handoff: MemberBrowserHandoffDto }> {
        const { authUserId, organizationId, postId } = params;
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const { post, provider } = await this._resolveMemberBrowserHandoffPost(organizationId, postId);
        assertHandoffReadableState(post.state);
        return { handoff: buildMemberBrowserHandoffDto(post, provider) };
    }

    async getMemberBrowserHandoffMedia(params: {
        authUserId: string;
        organizationId: string;
        postId: string;
        mediaIndex: number;
    }): Promise<{ buffer: Buffer; contentType: string; fileName: string }> {
        const { authUserId, organizationId, postId, mediaIndex } = params;
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const { post } = await this._resolveMemberBrowserHandoffPost(organizationId, postId);
        assertHandoffReadableState(post.state);

        const item = handoffMediaItemAtIndex(post.image, mediaIndex);
        if (!item?.path?.trim()) {
            throw new AppError("Media not found for this post", 404);
        }

        const upload = PostsService.handoffUploadProvider();
        const path = item.path.trim();
        let buffer: Buffer;
        let contentType: string;

        if (path.startsWith("http://") || path.startsWith("https://")) {
            let response: Response;
            try {
                response = await fetch(path);
            } catch {
                throw new AppError("Could not fetch remote media", 502);
            }
            if (!response.ok) {
                throw new AppError(`Could not fetch remote media (${response.status})`, 502);
            }
            buffer = Buffer.from(await response.arrayBuffer());
            contentType = response.headers.get("content-type")?.trim() || "application/octet-stream";
        } else {
            const downloaded = await upload.downloadObject(path);
            buffer = downloaded.buffer;
            contentType = downloaded.contentType?.trim() || "application/octet-stream";
        }

        return {
            buffer,
            contentType,
            fileName: fileNameFromMediaPath(path),
        };
    }

    private static handoffUploadProvider(): IUploadProvider {
        return UploadFactory.createStorage(storageR2Repository);
    }

    async completeMemberBrowserHandoff(params: {
        authUserId: string;
        organizationId: string;
        postId: string;
        releaseUrl?: string;
    }): Promise<{ id: string }> {
        const { authUserId, organizationId, postId, releaseUrl } = params;
        await this.integrationConnectionService.assertOrganizationMember(authUserId, organizationId);

        const { post, provider } = await this._resolveMemberBrowserHandoffPost(organizationId, postId);
        assertHandoffReadableState(post.state);

        const { releaseId, releaseUrl: storedReleaseUrl } = parseReleaseFieldsFromHandoffUrl(
            provider.identifier,
            releaseUrl
        );

        await this.postsRepository.updatePostRowPublishResult(postId, {
            state: "PUBLISHED",
            releaseId,
            releaseUrl: storedReleaseUrl,
            error: null,
        });

        const publishedRow: SocialPostLike = {
            ...post,
            state: "PUBLISHED",
            release_id: releaseId,
            release_url: storedReleaseUrl,
        };
        void this.launchShowcaseIngest
            ?.afterOpenQuokPublish({
                organizationId,
                post: publishedRow,
                releaseId,
                releaseUrl: storedReleaseUrl,
            })
            .catch((err) => {
                logger.warn({
                    msg: "[PostsService] launch showcase attach after handoff failed",
                    postId,
                    organizationId,
                    error: err instanceof Error ? err.message : String(err),
                });
            });

        await this._invalidatePostAnalyticsCaches(organizationId, postId);
        await this._invalidatePostMutationCaches({
            organizationId,
            postGroup: post.post_group,
            postIds: [postId],
        });

        return { id: postId };
    }

    private async _resolveMemberBrowserHandoffPost(
        organizationId: string,
        postId: string
    ): Promise<{ post: SocialPostLike; provider: SocialProvider }> {
        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }
        if (!post.integration_id) {
            throw new AppError("Channel not found for this post", 404);
        }

        const integrationRow = await this.integrationService.getById(organizationId, post.integration_id);
        const provider = this.integrationManager.getSocialIntegration(integrationRow?.provider_identifier ?? "");
        assertMemberBrowserHandoffPost(post, organizationId, integrationRow, provider);
        if (!provider) {
            throw new AppError("This post does not use member browser handoff", 400);
        }
        return { post, provider };
    }

    /** Invalidate cached post-level analytics for all date windows for this row. */
    private async _invalidatePostAnalyticsCaches(organizationId: string, postId: string): Promise<void> {
        if (!this.cacheInvalidator) return;
        const pattern = `integration:${organizationId}:post:${postId}:*`;
        await this.cacheInvalidator.invalidatePattern(pattern);
    }

    /**
     * Ensures a valid access token before calling Graph-backed provider methods.
     * On failed refresh, soft-deletes the channel.
     */
    private async ensureFreshSocialToken(
        integrationRow: IntegrationLike,
        organizationId: string,
        options?: { force?: boolean; provider?: SocialProvider | null }
    ): Promise<IntegrationLike | null> {
        const exp = integrationRow.token_expiration ? dayjs(integrationRow.token_expiration) : null;
        const expired = !exp || !exp.isValid() || exp.isBefore(dayjs());
        const provider =
            options?.provider ?? this.integrationManager.getSocialIntegration(integrationRow.provider_identifier);

        if (options?.force || expired) {
            const refreshed = await this.refreshIntegrationService.refresh(integrationRow);
            if (!refreshed || !refreshed.accessToken) {
                const removed = await this.integrationService.softDeleteChannel(
                    organizationId,
                    integrationRow.id,
                    integrationRow.internal_id
                );
                if (removed) {
                    logger.warn({
                        msg: "[PostsService] Removed channel after failed token refresh",
                        organizationId,
                        integrationId: integrationRow.id,
                    });
                }
                return null;
            }
            integrationRow.token = refreshed.accessToken;

            if (provider?.refreshWait) {
                await sleepMs(10_000);
            }
        }

        return integrationRow;
    }

    /**
     * Soft-delete every row in a post group (JWT session).
     */
    async deletePostGroup(postGroup: string, authUserId: string, organizationId?: string | null): Promise<void> {
        const rows = await this.postsRepository.listPostsByGroup(postGroup);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }
        const orgId = rows[0]!.organization_id;
        if (organizationId && organizationId !== orgId) {
            throw new AppError("Post group does not belong to that workspace", 400);
        }
        await this.integrationConnectionService.assertOrganizationMember(authUserId, orgId);
        const ids = rows.map((r) => r.id);
        await this.postsRepository.deleteTagAssignmentsForPostIds(ids);
        await this.postsRepository.softDeletePostsByGroup(postGroup);
        await this._invalidatePostMutationCaches({
            organizationId: orgId,
            postGroup,
            postIds: ids,
        });
    }

    /**
     * Soft-delete a post group when the workspace is already proven by API key scope
     * (`DELETE {api.prefix}/public/posts/:postId` — no JWT).
     */
    private async softDeletePostGroupForOrganization(postGroup: string, organizationId: string): Promise<void> {
        const rows = await this.postsRepository.listPostsByGroup(postGroup);
        if (!rows.length) {
            throw new AppError("Post group not found", 404);
        }
        const orgId = rows[0]!.organization_id;
        if (orgId !== organizationId) {
            throw new AppError("Post group does not belong to that workspace", 400);
        }
        const ids = rows.map((r) => r.id);
        await this.postsRepository.deleteTagAssignmentsForPostIds(ids);
        await this.postsRepository.softDeletePostsByGroup(postGroup);
        await this._invalidatePostMutationCaches({
            organizationId: orgId,
            postGroup,
            postIds: ids,
        });
    }

    /**
     * Programmatic single-post delete (`DELETE {api.prefix}/public/posts/:postId`).
     * (a post row never publishes in isolation; the group is the schedule unit).
     */
    async deletePostByIdProgrammatic(
        postId: string,
        organizationId: string
    ): Promise<{ postId: string; postGroup: string }> {
        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }
        await this.softDeletePostGroupForOrganization(post.post_group, organizationId);
        return { postId: post.id, postGroup: post.post_group };
    }

    /**
     * Programmatic row lookup for `GET {api.prefix}/public/posts/:postId` (org API key auth).
     * Returns the row id and parent `postGroup` for correlation with list responses.
     */
    async getPostSummaryProgrammatic(postId: string, organizationId: string): Promise<{ id: string; postGroup: string }> {
        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }
        return { id: post.id, postGroup: post.post_group };
    }

    /**
     * Dashboard kanban: human updates review todo (clears `is_agent_edited`).
     */
    async updatePostReviewTodo(input: {
        organizationId: string;
        authUserId: string;
        postId: string;
        note?: string | null;
        isReviewed?: boolean;
        kanbanManualFinishAcknowledged?: boolean;
    }): Promise<SocialPostLike[]> {
        await this.integrationConnectionService.assertOrganizationMember(input.authUserId, input.organizationId);
        const post = await this.postsRepository.getPostById(input.postId);
        if (!post || post.organization_id !== input.organizationId) {
            throw new AppError("Post not found", 404);
        }
        const rows = await this.applyPostGroupReviewTodoUpdate(post.post_group, input.organizationId, {
            note: input.note,
            isReviewed: input.isReviewed,
            kanbanManualFinishAcknowledged: input.kanbanManualFinishAcknowledged,
            isAgentEdited: false,
        });
        await this._invalidatePostMutationCaches({
            organizationId: input.organizationId,
            postGroup: post.post_group,
            postIds: rows.map((r) => r.id),
        });
        return rows;
    }

    /**
     * Programmatic kanban review todo (`PUT /public/posts/:postId/review-todo`).
     * Agent calls pass `isAgent: true` so rows stay flagged as agent-edited.
     */
    async updatePostReviewTodoProgrammatic(input: {
        organizationId: string;
        postId: string;
        note?: string | null;
        isReviewed?: boolean;
        isAgent?: boolean;
        kanbanManualFinishAcknowledged?: boolean;
    }): Promise<SocialPostLike[]> {
        const post = await this.postsRepository.getPostById(input.postId);
        if (!post || post.organization_id !== input.organizationId) {
            throw new AppError("Post not found", 404);
        }
        const rows = await this.applyPostGroupReviewTodoUpdate(post.post_group, input.organizationId, {
            note: input.note,
            isReviewed: input.isReviewed,
            kanbanManualFinishAcknowledged: input.kanbanManualFinishAcknowledged,
            isAgentEdited: input.isAgent === true,
        });
        await this._invalidatePostMutationCaches({
            organizationId: input.organizationId,
            postGroup: post.post_group,
            postIds: rows.map((r) => r.id),
        });
        return rows;
    }

    private async applyPostGroupReviewTodoUpdate(
        postGroup: string,
        organizationId: string,
        input: {
            note?: string | null;
            isReviewed?: boolean;
            kanbanManualFinishAcknowledged?: boolean;
            isAgentEdited: boolean;
        }
    ): Promise<SocialPostLike[]> {
        let rows: SocialPostLike[] | undefined;
        if (input.kanbanManualFinishAcknowledged === true) {
            rows = await this.postsRepository.updatePostGroupKanbanManualFinishAcknowledged(
                postGroup,
                organizationId,
                true
            );
        }
        if (
            input.note !== undefined ||
            input.isReviewed !== undefined ||
            input.kanbanManualFinishAcknowledged !== true
        ) {
            rows = await this.postsRepository.updatePostGroupReviewFields(postGroup, organizationId, {
                ...(input.note !== undefined ? { note: input.note } : {}),
                ...(input.isReviewed !== undefined ? { isReviewed: input.isReviewed } : {}),
                isAgentEdited: input.isAgentEdited,
            });
        }
        return rows ?? [];
    }

    /**
     * Programmatic candidates for `GET {api.prefix}/public/posts/:postId/missing` (org API key auth).
     * Same return shape as {@link getMissingPublishCandidates} but skips membership checks.
     */
    async getMissingPublishCandidatesProgrammatic(params: {
        organizationId: string;
        postId: string;
    }): Promise<{ id: string; url: string }[]> {
        const { organizationId, postId } = params;

        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }
        if (!post.integration_id || post.release_id !== "missing") {
            return [];
        }

        const integrationRow = await this.integrationService.getById(organizationId, post.integration_id);
        if (!integrationRow) {
            return [];
        }

        const provider = this.integrationManager.getSocialIntegration(integrationRow.provider_identifier);
        if (!provider?.missing) {
            return [];
        }
        const missingFn = provider.missing;

        const runMissing = async (forceRefresh: boolean): Promise<{ id: string; url: string }[]> => {
            const row = await this.ensureFreshSocialToken(integrationRow, organizationId, {
                force: forceRefresh,
                provider,
            });
            if (!row) {
                return [];
            }
            return missingFn(row.internal_id, row.token);
        };

        try {
            return await runMissing(false);
        } catch (e) {
            if (e instanceof ProviderAccessTokenExpiredError) {
                try {
                    return await runMissing(true);
                } catch {
                    return [];
                }
            }
            return [];
        }
    }

    /**
     * Programmatic release-id update (`PUT {api.prefix}/public/posts/:postId/release-id`).
     * Same semantics as {@link updatePostReleaseId} without membership checks.
     */
    async updatePostReleaseIdProgrammatic(params: {
        organizationId: string;
        postId: string;
        releaseId: string;
    }): Promise<{ id: string; releaseId: string }> {
        const { organizationId, postId, releaseId } = params;

        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }

        const trimmed = releaseId.trim();
        if (!trimmed.length) {
            throw new AppError("releaseId is required", 400);
        }

        const updated = await this.postsRepository.updateReleaseIdIfMissing(postId, organizationId, trimmed);
        if (!updated) {
            throw new AppError("Post cannot be linked", 400);
        }

        await this._invalidatePostAnalyticsCaches(organizationId, postId);

        await this._invalidatePostMutationCaches({
            organizationId,
            postGroup: post.post_group,
            postIds: [postId],
        });

        return { id: postId, releaseId: trimmed };
    }

    /**
     * Programmatic post analytics (`GET {api.prefix}/public/analytics/post/:postId`).
     * Same provider-driven flow as {@link checkPostAnalytics} but skips membership checks.
     */
    async checkPostAnalyticsProgrammatic(params: {
        organizationId: string;
        postId: string;
        dateWindowDays: number;
    }): Promise<AnalyticsData[] | { missing: true }> {
        const { organizationId, postId, dateWindowDays } = params;

        const post = await this.postsRepository.getPostById(postId);
        if (!post || post.organization_id !== organizationId) {
            throw new AppError("Post not found", 404);
        }

        return this.loadPostAnalyticsForRow({
            organizationId,
            postId,
            dateWindowDays,
            post,
        });
    }

    async updatePostGroup(input: Omit<CreatePostInput, "organizationId"> & { postGroup: string; organizationId?: string | null }): Promise<{
        postGroup: string;
        posts: SocialPostLike[];
    }> {
        const existing = await this.postsRepository.listPostsByGroup(input.postGroup);
        const preserved = existing[0];
        return this.replacePostGroupRows({
            postGroup: input.postGroup,
            organizationIdHint: input.organizationId,
            authUserId: input.authUserId,
            skipMembershipCheck: false,
            reviewFields: {
                note: preserved?.note ?? null,
                isReviewed: preserved?.is_reviewed ?? false,
                isAgentEdited: false,
            },
            body: input.body,
            bodiesByIntegrationId: input.bodiesByIntegrationId ?? null,
            media: input.media ?? null,
            mediaByIntegrationId: input.mediaByIntegrationId ?? null,
            integrationIds: input.integrationIds,
            isGlobal: input.isGlobal,
            scheduledAtIso: input.scheduledAtIso,
            repeatInterval: input.repeatInterval,
            tagNames: input.tagNames,
            status: input.status,
            providerSettingsByIntegrationId: input.providerSettingsByIntegrationId ?? null,
        });
    }

    /**
     * Replace all rows in a post group (same group id) — soft-delete siblings and insert fresh rows
     * with new ids. Used only by {@link updatePostGroup} when the composer changes content, channels,
     * tags, or schedule time. Draft ↔ scheduled toggles use {@link flipPostGroupStatusByPostId} instead.
     */
    private async replacePostGroupRows(params: {
        postGroup: string;
        organizationIdHint?: string | null;
        authUserId: string | null;
        skipMembershipCheck: boolean;
        body: string;
        bodiesByIntegrationId?: Record<string, string> | null;
        media?: PostMediaItemInput[] | null;
        mediaByIntegrationId?: Record<string, PostMediaItemInput[]> | null;
        integrationIds: string[];
        isGlobal: boolean;
        scheduledAtIso: string;
        repeatInterval: RepeatIntervalKey | null;
        tagNames: string[];
        status: "draft" | "scheduled";
        providerSettingsByIntegrationId?: Record<string, Record<string, unknown>> | null;
        reviewFields?: {
            note?: string | null;
            isAgentEdited?: boolean;
            isReviewed?: boolean;
        };
    }): Promise<{ postGroup: string; posts: SocialPostLike[] }> {
        const {
            postGroup,
            organizationIdHint: callerOrgId,
            authUserId,
            skipMembershipCheck,
            reviewFields,
            body,
            bodiesByIntegrationId,
            media,
            mediaByIntegrationId,
            integrationIds,
            isGlobal,
            scheduledAtIso,
            repeatInterval,
            tagNames,
            status,
            providerSettingsByIntegrationId,
        } = params;

        const existing = await this.postsRepository.listPostsByGroup(postGroup);
        if (!existing.length) throw new AppError("Post group not found", 404);
        const organizationId = existing[0]!.organization_id;

        if (existing.some((r) => r.state === "PUBLISHED" || r.state === "ERROR")) {
            throw new AppError("Cannot edit a published or failed post group", 400);
        }

        if (callerOrgId && callerOrgId !== organizationId) {
            throw new AppError("Post group does not belong to that workspace", 400);
        }

        // If this group is already scheduled at the same slot, allow "taken slot" when updating without moving.
        const alignedNext = new Date(scheduledAtIso);
        const nextPublishIso = Number.isNaN(alignedNext.getTime()) ? null : alignedNext.toISOString();
        // `publish_date` formatting can vary (`.000Z` vs `+00:00`, etc.). Compare instants, not strings.
        const alreadyAtThatSlot =
            nextPublishIso != null &&
            new Date(existing[0]!.publish_date).getTime() === new Date(nextPublishIso).getTime();
        const allowTakenSlot = status === "scheduled" && alreadyAtThatSlot;

        // Validate + build insert payload first (may throw on membership / provider rules / slot taken).
        const { toInsert, tagIds } = await this.buildPostGroupInsert({
            organizationId,
            authUserId,
            postGroup,
            body,
            bodiesByIntegrationId: bodiesByIntegrationId ?? null,
            providerSettingsByIntegrationId: providerSettingsByIntegrationId ?? null,
            media: media ?? null,
            mediaByIntegrationId: mediaByIntegrationId ?? null,
            integrationIds,
            isGlobal,
            scheduledAtIso,
            repeatInterval,
            tagNames,
            status,
            allowTakenSlot,
            skipMembershipCheck,
            reviewFields,
        });

        // Delete old tag links & rows; then reinsert with the same group id.
        const oldIds = existing.map((r) => r.id);
        await this.postsRepository.deleteTagAssignmentsForPostIds(oldIds);
        await this.postsRepository.softDeleteThreadRepliesByPostIds(oldIds);
        await this.postsRepository.softDeletePostsByGroup(postGroup);

        const inserted = await this.postsRepository.insertPostGroup(toInsert);
        await this.postsRepository.linkTagsToPosts(inserted.map((p) => p.id), tagIds);
        await this.persistThreadRepliesFromProviderSettings({
            organizationId,
            authUserId,
            posts: inserted,
            providerSettingsByIntegrationId: providerSettingsByIntegrationId ?? null,
        });
        const out = { postGroup, posts: inserted };
        await this.maybeEnqueueScheduledSocialPostOrchestration(organizationId, out.posts, status);
        await this._invalidatePostMutationCaches({
            organizationId,
            postGroup,
            postIds: [...new Set([...oldIds, ...inserted.map((p) => p.id)])],
        });
        return out;
    }

    /**
     * Invalidate tags list + calendar lists for an organization (tag CRUD or indirect tag changes).
     */
    private async _invalidateOrganizationPostsListCaches(params: { organizationId: string }): Promise<void> {
        const { organizationId } = params;
        const invalidateWithInvalidator = async () => {
            await this.cacheInvalidator!.invalidateKey(tagsListCacheKey(organizationId));
            await invalidatePostsCalendarListCachesForOrganization(
                organizationId,
                this.cacheInvalidator,
                undefined
            );
            logger.debug({ msg: "Invalidated organization posts list caches", organizationId });
        };

        if (this.cacheInvalidator) {
            try {
                await invalidateWithInvalidator();
            } catch (error) {
                logger.error({
                    msg: "Error invalidating organization posts list caches",
                    organizationId,
                    error: String(error),
                });
            }
            return;
        }

        if (this.cache) {
            try {
                await this.cache.del(tagsListCacheKey(organizationId));
                await invalidatePostsCalendarListCachesForOrganization(organizationId, undefined, this.cache);
            } catch (error) {
                logger.error({
                    msg: "Error deleting organization posts list cache keys",
                    organizationId,
                    error: String(error),
                });
            }
        }
    }

    /** Invalidate public preview caches for given post row ids (e.g. after composer comment insert). */
    private async _invalidatePostPreviewCaches(postIds: string[]): Promise<void> {
        if (postIds.length === 0) return;

        const invalidateWithInvalidator = async () => {
            for (const id of postIds) {
                await this.cacheInvalidator!.invalidateKey(`${CACHE_KEYS.POSTS_PREVIEW}:${id}`);
            }
        };

        if (this.cacheInvalidator) {
            try {
                await invalidateWithInvalidator();
            } catch (error) {
                logger.error({
                    msg: "Error invalidating post preview caches",
                    postIdsCount: postIds.length,
                    error: String(error),
                });
            }
            return;
        }

        if (this.cache) {
            try {
                for (const id of postIds) {
                    await this.cache.del(`${CACHE_KEYS.POSTS_PREVIEW}:${id}`);
                }
            } catch (error) {
                logger.error({
                    msg: "Error deleting post preview cache keys",
                    postIdsCount: postIds.length,
                    error: String(error),
                });
            }
        }
    }

    /**
     * Invalidate group detail, previews, calendar, and tags list after post create/update/delete.
     */
    private async _invalidatePostMutationCaches(params: {
        organizationId: string;
        postGroup: string;
        postIds: string[];
    }): Promise<void> {
        const { organizationId, postGroup, postIds } = params;

        const invalidateWithInvalidator = async () => {
            await this.cacheInvalidator!.invalidateKey(`${CACHE_KEYS.POSTS_GROUP}:${postGroup}`);
            for (const id of postIds) {
                await this.cacheInvalidator!.invalidateKey(`${CACHE_KEYS.POSTS_PREVIEW}:${id}`);
            }
            await invalidatePostsCalendarListCachesForOrganization(
                organizationId,
                this.cacheInvalidator,
                undefined
            );
            await this.cacheInvalidator!.invalidateKey(tagsListCacheKey(organizationId));
            await this.cacheInvalidator!.invalidateEntity(CACHE_KEYS.POSTS, postGroup);
            logger.debug({
                msg: "Invalidated post mutation caches",
                organizationId,
                postGroup,
                postIdsCount: postIds.length,
            });
        };

        if (this.cacheInvalidator) {
            try {
                await invalidateWithInvalidator();
            } catch (error) {
                logger.error({
                    msg: "Error invalidating post mutation caches",
                    organizationId,
                    postGroup,
                    error: String(error),
                });
            }
            return;
        }

        if (this.cache) {
            try {
                await this.cache.del(`${CACHE_KEYS.POSTS_GROUP}:${postGroup}`);
                for (const id of postIds) {
                    await this.cache.del(`${CACHE_KEYS.POSTS_PREVIEW}:${id}`);
                }
                await invalidatePostsCalendarListCachesForOrganization(organizationId, undefined, this.cache);
                await this.cache.del(tagsListCacheKey(organizationId));
            } catch (error) {
                logger.error({
                    msg: "Error deleting post mutation cache keys",
                    organizationId,
                    postGroup,
                    error: String(error),
                });
            }
        }
    }

    /**
     * When `scheduledSocialPost` uses BullMQ, enqueue a delayed Flowcraft run for this group.
     * Must be awaited by callers: fire-and-forget (`void`) is unsafe on Vercel — the function can
     * freeze after the HTTP response and drop the Redis enqueue, leaving `QUEUE` rows with no job.
     */
    private async maybeEnqueueScheduledSocialPostOrchestration(
        organizationId: string,
        posts: SocialPostLike[],
        status: "draft" | "scheduled"
    ): Promise<void> {
        if (status !== "scheduled") return;
        const soc = (config as { bullmq?: { scheduledSocialPost?: { transport?: string; enabled?: boolean } } }).bullmq
            ?.scheduledSocialPost;
        if (!soc?.enabled || soc?.transport !== "bullmq") return;
        const first = posts.find((p) => p.state === "QUEUE" && p.integration_id);
        if (!first) return;

        // Supabase/Postgres can return timestamptz with a space separator and short offsets (e.g. `2026-04-23 13:03:00+00`).
        // Normalize to a JS-parseable ISO-ish string before computing delay.
        const normalizeTimestamptz = (raw: string): string => {
            let s = String(raw ?? "").trim();
            if (!s) return s;
            // Replace first space between date/time with `T`.
            s = s.replace(" ", "T");
            // Convert "+0000" → "+00:00"
            s = s.replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
            // Convert "+00" → "+00:00"
            s = s.replace(/([+-]\d{2})$/, "$1:00");
            return s;
        };

        const publishMs = new Date(normalizeTimestamptz(first.publish_date)).getTime();
        if (Number.isNaN(publishMs)) {
            logger.warn({
                msg: "[PostsService] Could not parse publish_date for scheduled post enqueue; skipping",
                publish_date: first.publish_date,
                postGroup: first.post_group,
                organizationId,
            });
            throw new AppError("Could not schedule post: invalid publish time", 500, {
                metadata: { postGroup: first.post_group, organizationId, publish_date: first.publish_date },
            });
        }
        const delayMs = Math.max(0, publishMs - Date.now());
        try {
            const mod = (await import("openquok-orchestrator")) as any;
            const runScheduledSocialPostOrchestration =
                mod?.runScheduledSocialPostOrchestration ?? mod?.default?.runScheduledSocialPostOrchestration;
            if (typeof runScheduledSocialPostOrchestration !== "function") {
                throw new TypeError("runScheduledSocialPostOrchestration is not a function");
            }
            const ok = await runScheduledSocialPostOrchestration({
                organizationId,
                postGroup: first.post_group,
                delayMs,
            });
            if (!ok) {
                logger.warn({
                    msg: "[PostsService] Failed to enqueue scheduled social post workflow (BullMQ)",
                    organizationId,
                    postGroup: first.post_group,
                    delayMs,
                });
                throw new AppError(
                    "Post was saved but the publish job could not be queued. Try scheduling again.",
                    503,
                    {
                        metadata: {
                            postGroup: first.post_group,
                            organizationId,
                            delayMs,
                        },
                    }
                );
            }
        } catch (err) {
            if (err instanceof AppError) throw err;
            logger.error({
                msg: "[PostsService] Error enqueueing scheduled social post workflow",
                organizationId,
                postGroup: first.post_group,
                delayMs,
                error: err instanceof Error ? err.message : String(err),
            });
            throw new AppError(
                "Post was saved but the publish job could not be queued. Try scheduling again.",
                503,
                {
                    metadata: {
                        postGroup: first.post_group,
                        organizationId,
                        delayMs,
                    },
                    cause: err instanceof Error ? err : null,
                }
            );
        }
    }

    /** Rejects create/update/schedule when any selected channel is disabled (UI parity). */
    private assertIntegrationsNotDisabled(integrations: IntegrationLike[], integrationIds: string[]): void {
        const disabledIds = new Set(
            integrations.filter((r) => r.deleted_at == null && r.disabled).map((r) => r.id)
        );
        for (const id of integrationIds) {
            if (disabledIds.has(id)) {
                throw new AppError("This channel is disabled.", 400);
            }
        }
    }

    private async resolveTagIds(organizationId: string, names: string[]): Promise<string[]> {
        const ids: string[] = [];
        for (const name of names) {
            const existing = await this.postsRepository.findTagByOrgAndName(organizationId, name);
            if (existing) {
                ids.push(existing.id);
                continue;
            }
            try {
                const created = await this.postsRepository.insertTag(organizationId, name, DEFAULT_TAG_COLOR);
                ids.push(created.id);
            } catch {
                const again = await this.postsRepository.findTagByOrgAndName(organizationId, name);
                if (again) ids.push(again.id);
            }
        }
        return ids;
    }

    private async persistThreadRepliesFromProviderSettings(params: {
        organizationId: string;
        /** Auth user id when available; when omitted (programmatic API), created_by_user_id is null. */
        authUserId?: string | null;
        posts: SocialPostLike[];
        providerSettingsByIntegrationId: Record<string, Record<string, unknown>> | null;
    }): Promise<void> {
        const { organizationId, authUserId = null, posts, providerSettingsByIntegrationId } = params;
        if (!providerSettingsByIntegrationId) return;

        let createdByUserId: string | null = null;
        if (authUserId && authUserId.trim().length > 0) {
            const { userId } = await this.organizationRepository.findUserIdByAuthId(authUserId);
            createdByUserId = userId ?? null;
        }

        const integrations = await this.integrationService.listByOrganization(organizationId);
        const providerByIntegrationId = new Map<string, string>(
            integrations.map((i) => [i.id, (i.provider_identifier ?? "").trim().toLowerCase()])
        );

        const rows: PostThreadReplyInsert[] = [];
        for (const post of posts) {
            const integrationId = post.integration_id;
            if (!integrationId) continue;
            const settings = providerSettingsByIntegrationId[integrationId];
            if (!settings) continue;
            const pid = providerByIntegrationId.get(integrationId) ?? "";
            const drafts = extractFollowUpRepliesFromProviderSettingsObject(settings, pid);
            for (const r of drafts) {
                const content = r.message.trim();
                if (!content) continue;
                rows.push({
                    organization_id: organizationId,
                    post_id: post.id,
                    integration_id: integrationId,
                    content,
                    delay_seconds: Math.max(0, Math.floor(r.delaySeconds)),
                    state: "QUEUE",
                    release_id: null,
                    release_url: null,
                    error: null,
                    deleted_at: null,
                    created_by_user_id: createdByUserId,
                });
            }
        }
        if (rows.length === 0) return;
        await this.postsRepository.insertThreadReplies(rows);
    }
}
