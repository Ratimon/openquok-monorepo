import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type {
    LaunchShowcaseCommunityService,
    LaunchShowcaseNotePublicDto,
} from "./LaunchShowcaseCommunityService";
import type {
    LaunchShowcaseChartRowRpc,
    LaunchShowcaseChartTab,
    LaunchShowcaseNoteRow,
    LaunchShowcasePlatform,
    LaunchShowcasePostRow,
    LaunchShowcasePublicProductCatalogRowRpc,
    LaunchShowcasePublicProductCatalogSort,
    LaunchShowcaseSku,
} from "../data/types/launchShowcaseTypes";
import {
    formatCommunityNoteExcerpt,
    type LaunchShowcaseCommunityNotePromptKey,
} from "../utils/launchShowcase/launchShowcaseCommunityNotePrompts";
import {
    pricingLabelFromProfileData,
    slugifyLaunchProductTag,
    tagsFromProfileData,
} from "../utils/launchShowcase/launchShowcaseProductProfileTags";

const SHARE_HIDDEN_PLATFORMS = new Set<LaunchShowcasePlatform>(["youtube", "threads"]);

export type LaunchShowcaseChartPostDto = {
    platform: LaunchShowcasePlatform;
    title: string | null;
    caption: string | null;
    postUrl: string;
    mediaKind: LaunchShowcasePostRow["media_kind"];
};

export type LaunchShowcaseChartTopNoteDto = {
    id: string;
    promptKey: LaunchShowcaseCommunityNotePromptKey;
    questionText: string;
    excerpt: string;
    score: number;
    ratingCount: number;
};

export type LaunchShowcaseChartRowDto = {
    postGroupId: string;
    entryId: string;
    listingSlug: string;
    listingOrganizationId: string;
    businessName: string;
    businessLogoUrl: string | null;
    rank: number;
    rankDelta: number | null;
    viewGain: number;
    commentGain: number;
    shareGain: number;
    likeGain: number;
    gainIsLifetime: boolean;
    groupPublishedAt: string;
    showShareMetric: boolean;
    leadPost: LaunchShowcaseChartPostDto | null;
    topNote: LaunchShowcaseChartTopNoteDto | null;
    communityNotes: LaunchShowcaseNotePublicDto[];
    viewerIsOwner: boolean;
    viewerIsFollowing: boolean;
    weekCommunityNoteCount: number;
};

export type LaunchShowcaseChartResponseDto = {
    windowDays: number;
    tab: LaunchShowcaseChartTab;
    platform: LaunchShowcasePlatform | null;
    rows: LaunchShowcaseChartRowDto[];
    totalCount: number;
};

export type LaunchShowcaseProductCatalogItemDto = {
    slug: string;
    name: string;
    tagline: string | null;
    logoUrl: string | null;
    tags: string[];
    approvedAt: string;
    launchSku: LaunchShowcaseSku;
    pricingLabel: string | null;
};

export type LaunchShowcaseProductCatalogResponseDto = {
    items: LaunchShowcaseProductCatalogItemDto[];
    total: number;
    limit: number;
    offset: number;
    sort: LaunchShowcasePublicProductCatalogSort;
};

export type LaunchShowcaseProductTagDto = {
    slug: string;
    label: string;
    count: number;
};

const PUBLIC_PRODUCT_CATALOG_OR_TAG_FETCH_CAP = 500;

function pickLeadPost(posts: LaunchShowcasePostRow[]): LaunchShowcasePostRow | null {
    if (posts.length === 0) return null;
    const video = posts.find((p) => p.media_kind === "video");
    if (video) return video;
    return posts.slice().sort((a, b) => b.published_at.localeCompare(a.published_at))[0] ?? null;
}

export class LaunchShowcaseService {
    constructor(
        private readonly launchShowcaseRepository: LaunchShowcaseRepository,
        private readonly launchShowcaseCommunityService: Pick<
            LaunchShowcaseCommunityService,
            "listNotesForPostGroups"
        >
    ) {}

    async listPublicChart(input: {
        windowDays: number;
        tab: LaunchShowcaseChartTab;
        platform?: LaunchShowcasePlatform;
        search?: string;
        limit: number;
        offset: number;
        viewerUserId?: string | null;
    }): Promise<LaunchShowcaseChartResponseDto> {
        const rpcRows = await this.launchShowcaseRepository.listChartRows({
            windowDays: input.windowDays,
            tab: input.tab,
            platform: input.platform ?? null,
            search: input.search ?? null,
            limit: input.limit,
            offset: input.offset,
        });

        const entryIds = rpcRows.map((r) => r.entry_id);
        const orgByEntryId = await this.launchShowcaseRepository.mapOrganizationIdByEntryIds(entryIds);

        let viewerOrganizationIds: string[] = [];
        let followedEntryIds = new Set<string>();
        if (input.viewerUserId) {
            viewerOrganizationIds = await this.launchShowcaseRepository.listOrganizationIdsForUser(
                input.viewerUserId
            );
            followedEntryIds = await this.launchShowcaseRepository.listFollowedEntryIds(
                input.viewerUserId,
                entryIds
            );
        }
        const viewerOrgSet = new Set(viewerOrganizationIds);

        const groupIds = rpcRows.map((r) => r.post_group_id);
        const posts = await this.launchShowcaseRepository.listPostsForPostGroups(groupIds);
        const postsByGroup = new Map<string, LaunchShowcasePostRow[]>();
        for (const post of posts) {
            const list = postsByGroup.get(post.post_group_id) ?? [];
            list.push(post);
            postsByGroup.set(post.post_group_id, list);
        }

        const noteIds = rpcRows.map((r) => r.top_note_id).filter((id): id is string => Boolean(id));
        const notes = await this.launchShowcaseRepository.listNotesByIds(noteIds);
        const noteById = new Map(notes.map((n) => [n.id, n]));

        const notesByPostGroup = await this.launchShowcaseCommunityService.listNotesForPostGroups({
            postGroupIds: groupIds,
            viewerUserId: input.viewerUserId ?? null,
        });

        const rows = rpcRows.map((row) => {
            const listingOrganizationId = orgByEntryId.get(row.entry_id) ?? "";
            return {
                ...this.toChartRowDto(row, postsByGroup, noteById),
                listingOrganizationId,
                communityNotes: notesByPostGroup.get(row.post_group_id) ?? [],
                viewerIsOwner: listingOrganizationId
                    ? viewerOrgSet.has(listingOrganizationId)
                    : false,
                viewerIsFollowing: followedEntryIds.has(row.entry_id),
            };
        });

        const totalCount = rpcRows.length > 0 ? Number(rpcRows[0].total_count) : 0;

        return {
            windowDays: input.windowDays,
            tab: input.tab,
            platform: input.platform ?? null,
            rows,
            totalCount,
        };
    }

    async listPublicProductCatalog(input: {
        search?: string;
        tagSlug?: string;
        tagSlugs?: string[];
        launchSku?: LaunchShowcaseSku;
        sort: LaunchShowcasePublicProductCatalogSort;
        limit: number;
        offset: number;
    }): Promise<LaunchShowcaseProductCatalogResponseDto> {
        const normalizedOrTags = [
            ...new Set(
                [
                    input.tagSlug?.trim().toLowerCase() ?? "",
                    ...(input.tagSlugs ?? []).map((s) => s.trim().toLowerCase()),
                ].filter((s) => s.length > 0)
            ),
        ];
        const singleTagSlug = normalizedOrTags.length === 1 ? normalizedOrTags[0] : undefined;

        if (normalizedOrTags.length <= 1) {
            const rows = await this.launchShowcaseRepository.listPublicProductCatalog({
                search: input.search ?? null,
                tagSlug: singleTagSlug ?? null,
                launchSku: input.launchSku ?? null,
                sort: input.sort,
                limit: input.limit,
                offset: input.offset,
            });
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return {
                items: rows.map((row) => this.toProductCatalogItemDto(row)),
                total,
                limit: input.limit,
                offset: input.offset,
                sort: input.sort,
            };
        }

        const rows = await this.launchShowcaseRepository.listPublicProductCatalog({
            search: input.search ?? null,
            tagSlug: null,
            launchSku: input.launchSku ?? null,
            sort: input.sort,
            limit: PUBLIC_PRODUCT_CATALOG_OR_TAG_FETCH_CAP,
            offset: 0,
        });
        const tagSet = new Set(normalizedOrTags);
        const filtered = rows.filter((row) => {
            const labels = tagsFromProfileData(row.profile_data);
            return labels.some((label) => tagSet.has(slugifyLaunchProductTag(label)));
        });

        const sorted = this.sortPublicProductCatalogRows(filtered, input.sort);
        const page = sorted.slice(input.offset, input.offset + input.limit);

        return {
            items: page.map((row) => this.toProductCatalogItemDto(row)),
            total: sorted.length,
            limit: input.limit,
            offset: input.offset,
            sort: input.sort,
        };
    }

    async listPublicProductTags(limit: number): Promise<LaunchShowcaseProductTagDto[]> {
        const rows = await this.launchShowcaseRepository.listPublicProductTags(limit);
        return rows.map((row) => ({
            slug: row.tag_slug,
            label: row.tag_label,
            count: Number(row.product_count),
        }));
    }

    private sortPublicProductCatalogRows(
        rows: LaunchShowcasePublicProductCatalogRowRpc[],
        sort: LaunchShowcasePublicProductCatalogSort
    ): LaunchShowcasePublicProductCatalogRowRpc[] {
        const copy = rows.slice();
        if (sort === "name") {
            copy.sort((a, b) => {
                const byName = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
                if (byName !== 0) return byName;
                return a.slug.localeCompare(b.slug);
            });
            return copy;
        }
        copy.sort((a, b) => {
            const byApproved = b.approved_at.localeCompare(a.approved_at);
            if (byApproved !== 0) return byApproved;
            return a.slug.localeCompare(b.slug);
        });
        return copy;
    }

    private toProductCatalogItemDto(
        row: LaunchShowcasePublicProductCatalogRowRpc
    ): LaunchShowcaseProductCatalogItemDto {
        return {
            slug: row.slug,
            name: row.name,
            tagline: row.tagline,
            logoUrl: row.logo_url,
            tags: tagsFromProfileData(row.profile_data),
            approvedAt: row.approved_at,
            launchSku: row.launch_sku,
            pricingLabel: pricingLabelFromProfileData(row.profile_data),
        };
    }

    private toChartRowDto(
        row: LaunchShowcaseChartRowRpc,
        postsByGroup: Map<string, LaunchShowcasePostRow[]>,
        noteById: Map<string, LaunchShowcaseNoteRow>
    ): LaunchShowcaseChartRowDto {
        const groupPosts = postsByGroup.get(row.post_group_id) ?? [];
        const lead = pickLeadPost(groupPosts);
        const showShareMetric = groupPosts.some((p) => !SHARE_HIDDEN_PLATFORMS.has(p.platform));

        let topNote: LaunchShowcaseChartTopNoteDto | null = null;
        if (row.top_note_id && row.top_note_score != null && row.top_note_rating_count != null) {
            const note = noteById.get(row.top_note_id);
            if (note) {
                const questionText = note.question_text?.trim() || "Why is this working?";
                topNote = {
                    id: note.id,
                    promptKey: (note.prompt_key ?? "why_working") as LaunchShowcaseCommunityNotePromptKey,
                    questionText,
                    excerpt: formatCommunityNoteExcerpt(questionText, note.body),
                    score: row.top_note_score,
                    ratingCount: row.top_note_rating_count,
                };
            }
        }

        return {
            postGroupId: row.post_group_id,
            entryId: row.entry_id,
            listingSlug: row.listing_slug,
            listingOrganizationId: "",
            businessName: row.business_name,
            businessLogoUrl: row.business_logo_url,
            rank: Number(row.rank),
            rankDelta: row.rank_delta,
            viewGain: Number(row.view_gain),
            commentGain: Number(row.comment_gain),
            shareGain: Number(row.share_gain),
            likeGain: Number(row.like_gain),
            gainIsLifetime: row.gain_is_lifetime,
            groupPublishedAt: row.group_published_at,
            showShareMetric,
            leadPost: lead
                ? {
                      platform: lead.platform,
                      title: lead.title,
                      caption: lead.caption,
                      postUrl: lead.post_url,
                      mediaKind: lead.media_kind,
                  }
                : null,
            topNote,
            communityNotes: [],
            viewerIsOwner: false,
            viewerIsFollowing: false,
            weekCommunityNoteCount: Number(row.week_community_note_count ?? 0),
        };
    }
}