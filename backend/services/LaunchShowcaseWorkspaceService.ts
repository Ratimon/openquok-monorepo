import type { AutoLaunchRepository } from "../repositories/AutoLaunchRepository";
import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { LaunchShowcaseBillingService } from "./LaunchShowcaseBillingService";
import type {
    LaunchShowcaseEntryRow,
    LaunchShowcaseNoteRating,
    LaunchShowcasePostRow,
    LaunchShowcaseSku,
} from "../data/types/launchShowcaseTypes";
import { AppError } from "../errors/AppError";
import { qualifyingNoteCutoffIso } from "../utils/launchShowcase/launchShowcaseDofollowRules";
import {
    FREE_WEEKLY_NEW_POST_GROUP_LIMIT,
    rollingWeekStartIso,
} from "../utils/launchShowcase/launchShowcaseLimits";
import type { ListingRepository } from "../repositories/ListingRepository";

const SIX_MONTHS_MS = 183 * 24 * 60 * 60 * 1000;
const NOTE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export type LaunchShowcaseWorkspaceSettingsDto = {
    defaultImportProductProfileId: string | null;
    creditBalance: number;
    bundledLaunchSku: "standard" | "premium" | null;
    bundledLaunchGrantConsumed: boolean;
    primaryListingSlug: string | null;
    primaryLaunchSku: LaunchShowcaseSku | null;
    freeLaunchAvailable: boolean;
    freeLaunchListingSlug: string | null;
    weeklyNewListingsUsed: number;
    weeklyNewListingsLimit: number | null;
    onChartPostGroups: number;
    websiteDofollow: boolean;
    nextQualifyingNoteBy: string | null;
    chartAutoListIncluded: boolean;
    schedulerTrialBlocksLaunch: boolean;
};

export type LaunchShowcaseOwnerOverviewDto = {
    entry: {
        id: string;
        slug: string;
        status: LaunchShowcaseEntryRow["status"];
        launchSku: LaunchShowcaseSku;
        targetLaunchSku: LaunchShowcaseSku;
        productProfileId: string;
        productName: string | null;
        approvedAt: string | null;
        websiteFollow: boolean;
    };
    weeklyNewListingsUsed: number;
    weeklyNewListingsLimit: number | null;
    onChartPostGroups: number;
    totalPostGroups: number;
    changelog: string | null;
};

export type LaunchShowcaseCreatorTopPostDto = {
    id: string;
    listingSlug: string;
    productName: string;
    platform: LaunchShowcasePostRow["platform"];
    title: string | null;
    caption: string | null;
    postUrl: string;
    viewCount: number;
    publishedAt: string;
    onChart: boolean;
    websiteFollow: boolean;
};

export type LaunchShowcaseCreatorHelpfulNoteDto = {
    id: string;
    body: string;
    createdAt: string;
    score: number;
    ratingCount: number;
    listingSlug: string;
    productName: string;
    postTitle: string | null;
};

function chartChangelogFromProfile(profileData: Record<string, unknown> | null): string | null {
    if (!profileData) return null;
    const raw = profileData.chart_changelog;
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
}

function ratingToScore(rating: LaunchShowcaseNoteRating): number {
    if (rating === "helpful") return 1;
    if (rating === "not_helpful") return -1;
    return 0;
}

export class LaunchShowcaseWorkspaceService {
    constructor(
        private readonly launchShowcaseRepository: LaunchShowcaseRepository,
        private readonly autoLaunchRepository: AutoLaunchRepository,
        private readonly launchShowcaseBillingService: LaunchShowcaseBillingService,
        private readonly listingRepository: ListingRepository
    ) {}

    async getWorkspaceSettings(organizationId: string): Promise<LaunchShowcaseWorkspaceSettingsDto> {
        const [row, chartAutoListIncluded, schedulerTrialBlocksLaunch, freeLaunchConsuming] =
            await Promise.all([
                this.launchShowcaseRepository.ensureOrganizationEntitlements(organizationId),
                this.launchShowcaseBillingService.chartAutoListIncludedForOrganization(organizationId),
                this.launchShowcaseBillingService.schedulerTrialBlocksLaunchForOrganization(
                    organizationId
                ),
                this.launchShowcaseRepository.findFreeLaunchConsumingEntry(organizationId),
            ]);
        const freeLaunchAvailable = freeLaunchConsuming == null;

        const entries = await this.launchShowcaseRepository.listEntriesForOrganization(organizationId);
        await Promise.all(
            entries.map((e) => this.launchShowcaseRepository.deleteEmptyPostGroupsForEntry(e.id))
        );
        let primaryEntry: LaunchShowcaseEntryRow | null = null;
        if (row.default_import_product_profile_id) {
            primaryEntry =
                entries.find((e) => e.product_profile_id === row.default_import_product_profile_id) ?? null;
        }
        if (!primaryEntry) {
            primaryEntry =
                entries.find((e) => e.status === "approved") ??
                entries[0] ??
                null;
        }

        let weeklyNewListingsUsed = 0;
        let weeklyNewListingsLimit: number | null = null;
        let onChartPostGroups = 0;
        let websiteDofollow = false;
        let nextQualifyingNoteBy: string | null = null;
        let primaryListingSlug: string | null = null;
        let primaryLaunchSku: LaunchShowcaseSku | null = null;

        if (primaryEntry) {
            primaryListingSlug = primaryEntry.slug;
            primaryLaunchSku = primaryEntry.launch_sku;
            weeklyNewListingsLimit =
                await this.launchShowcaseBillingService.resolveWeeklyNewPostGroupLimitForEntry({
                    organizationId,
                    entry: primaryEntry,
                });
            weeklyNewListingsUsed = await this.launchShowcaseRepository.countPostGroupsCreatedSince(
                primaryEntry.id,
                rollingWeekStartIso()
            );
            onChartPostGroups = await this.launchShowcaseRepository.countOnChartGroups(primaryEntry.id);
            websiteDofollow = primaryEntry.dofollow_override === "follow";
            nextQualifyingNoteBy = await this.nextQualifyingNoteDeadline(
                organizationId,
                primaryEntry
            );
        } else {
            weeklyNewListingsLimit = chartAutoListIncluded ? null : FREE_WEEKLY_NEW_POST_GROUP_LIMIT;
        }

        return {
            defaultImportProductProfileId: row.default_import_product_profile_id,
            creditBalance: row.credit_balance,
            bundledLaunchSku: row.bundled_launch_sku,
            bundledLaunchGrantConsumed: row.bundled_launch_grant_consumed,
            primaryListingSlug,
            primaryLaunchSku,
            freeLaunchAvailable,
            freeLaunchListingSlug: freeLaunchConsuming?.slug ?? null,
            weeklyNewListingsUsed,
            weeklyNewListingsLimit,
            onChartPostGroups,
            websiteDofollow,
            nextQualifyingNoteBy,
            chartAutoListIncluded,
            schedulerTrialBlocksLaunch,
        };
    }

    async setDefaultImportProductProfile(params: {
        organizationId: string;
        productProfileId: string | null;
    }): Promise<LaunchShowcaseWorkspaceSettingsDto> {
        if (params.productProfileId) {
            const profile = await this.autoLaunchRepository.findProfileById(params.productProfileId);
            if (!profile || profile.organization_id !== params.organizationId) {
                throw new AppError("Business profile not found", 404);
            }
        }
        await this.launchShowcaseRepository.setDefaultImportProductProfile(
            params.organizationId,
            params.productProfileId
        );
        return this.getWorkspaceSettings(params.organizationId);
    }

    async getOwnerOverview(
        organizationId: string,
        listingSlug: string
    ): Promise<LaunchShowcaseOwnerOverviewDto> {
        const entry = await this.launchShowcaseRepository.findEntryBySlugForOrganization(
            listingSlug,
            organizationId
        );
        if (!entry) {
            throw new AppError("Listing not found", 404);
        }
        await this.launchShowcaseRepository.deleteEmptyPostGroupsForEntry(entry.id);
        const profile = await this.launchShowcaseRepository.getProductProfileForEntry(entry.product_profile_id);
        const weeklyNewListingsLimit =
            await this.launchShowcaseBillingService.resolveWeeklyNewPostGroupLimitForEntry({
                organizationId,
                entry,
            });
        const weeklyNewListingsUsed = await this.launchShowcaseRepository.countPostGroupsCreatedSince(
            entry.id,
            rollingWeekStartIso()
        );
        const onChartPostGroups = await this.launchShowcaseRepository.countOnChartGroups(entry.id);
        const totalPostGroups = await this.launchShowcaseRepository.countPostGroupsForEntry(entry.id);

        return {
            entry: {
                id: entry.id,
                slug: entry.slug,
                status: entry.status,
                launchSku: entry.launch_sku,
                targetLaunchSku: entry.target_launch_sku ?? entry.launch_sku,
                productProfileId: entry.product_profile_id,
                productName: profile?.name ?? null,
                approvedAt: entry.approved_at,
                websiteFollow: entry.dofollow_override === "follow",
            },
            weeklyNewListingsUsed,
            weeklyNewListingsLimit,
            onChartPostGroups,
            totalPostGroups,
            changelog: chartChangelogFromProfile(
                (profile?.profile_data as Record<string, unknown> | null) ?? null
            ),
        };
    }

    async listCreatorTopPosts(username: string): Promise<LaunchShowcaseCreatorTopPostDto[]> {
        const userId = await this.listingRepository.findUserIdByUsername(username);
        if (!userId) return [];

        const organizationIds = await this.launchShowcaseRepository.listOrganizationIdsForUser(userId);
        const entries = await this.launchShowcaseRepository.listApprovedEntriesForOrganizations(organizationIds);
        if (entries.length === 0) return [];

        const entryById = new Map(entries.map((e) => [e.id, e]));
        const profileNames = new Map<string, string>();
        for (const entry of entries) {
            const profile = await this.launchShowcaseRepository.getProductProfileForEntry(entry.product_profile_id);
            profileNames.set(entry.id, profile?.name ?? entry.slug);
        }

        const groups = (
            await Promise.all(
                entries.map((e) => this.launchShowcaseRepository.listPostGroupsForEntry(e.id))
            )
        ).flat();
        const posts = await this.launchShowcaseRepository.listPostsForPostGroups(groups.map((g) => g.id));
        const groupById = new Map(groups.map((g) => [g.id, g]));

        const ranked: LaunchShowcaseCreatorTopPostDto[] = [];
        for (const post of posts) {
            const group = groupById.get(post.post_group_id);
            if (!group) continue;
            const entry = entryById.get(group.entry_id);
            if (!entry) continue;
            const viewCount = await this.launchShowcaseRepository.getLatestViewCountForShowcasePost(post.id);
            ranked.push({
                id: post.id,
                listingSlug: entry.slug,
                productName: profileNames.get(entry.id) ?? entry.slug,
                platform: post.platform,
                title: post.title,
                caption: post.caption,
                postUrl: post.post_url,
                viewCount,
                publishedAt: post.published_at,
                onChart: group.on_chart,
                websiteFollow: entry.dofollow_override === "follow",
            });
        }

        ranked.sort((a, b) => b.viewCount - a.viewCount || b.publishedAt.localeCompare(a.publishedAt));
        return ranked.slice(0, 24);
    }

    async listCreatorHelpfulNotes(username: string): Promise<LaunchShowcaseCreatorHelpfulNoteDto[]> {
        const userId = await this.listingRepository.findUserIdByUsername(username);
        if (!userId) return [];

        const notes = await this.launchShowcaseRepository.listNotesByAuthorOnApprovedPosts(userId, 50);
        if (notes.length === 0) return [];

        const ratings = await this.launchShowcaseRepository.listRatingsForNotes(notes.map((n) => n.id));
        const scoreByNote = new Map<string, { score: number; count: number }>();
        for (const r of ratings) {
            const prev = scoreByNote.get(r.note_id) ?? { score: 0, count: 0 };
            prev.score += ratingToScore(r.rating);
            prev.count += 1;
            scoreByNote.set(r.note_id, prev);
        }

        const out: LaunchShowcaseCreatorHelpfulNoteDto[] = [];
        for (const note of notes) {
            const aggregate = scoreByNote.get(note.id) ?? { score: 0, count: 0 };
            if (aggregate.score <= 0) continue;

            const group = await this.launchShowcaseRepository.getPostGroupCommunityContext(note.post_group_id);
            if (!group) continue;
            const entry = await this.launchShowcaseRepository.findEntryById(group.entryId);
            if (!entry) continue;
            const profile = await this.launchShowcaseRepository.getProductProfileForEntry(entry.product_profile_id);
            const posts = await this.launchShowcaseRepository.listPostsForPostGroups([note.post_group_id]);
            const postTitle = posts[0]?.title ?? posts[0]?.caption ?? null;

            out.push({
                id: note.id,
                body: note.body,
                createdAt: note.created_at,
                score: aggregate.score,
                ratingCount: aggregate.count,
                listingSlug: entry.slug,
                productName: profile?.name ?? entry.slug,
                postTitle,
            });
        }

        out.sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt));
        return out.slice(0, 24);
    }

    private async nextQualifyingNoteDeadline(
        organizationId: string,
        entry: LaunchShowcaseEntryRow
    ): Promise<string | null> {
        if (entry.launch_sku === "premium") return null;
        if (entry.launch_sku === "free" && entry.dofollow_override === "follow") {
            return null;
        }

        const now = new Date();
        const needsNoteForStandard =
            entry.launch_sku === "standard" &&
            entry.approved_at &&
            now.getTime() - new Date(entry.approved_at).getTime() >= SIX_MONTHS_MS &&
            entry.dofollow_override !== "follow";

        const needsNoteForFree =
            entry.launch_sku === "free" && entry.dofollow_override !== "follow";

        if (!needsNoteForStandard && !needsNoteForFree) return null;

        const sinceIso = qualifyingNoteCutoffIso(now);
        const hasRecent = await this.launchShowcaseRepository.organizationHasQualifyingOutsideNoteSince(
            organizationId,
            sinceIso
        );
        if (hasRecent) return null;

        return new Date(now.getTime() + NOTE_WINDOW_MS).toISOString();
    }
}