import type { SupabaseClient } from "@supabase/supabase-js";

import type {
    LaunchShowcaseChartRowRpc,
    LaunchShowcaseChartTab,
    LaunchShowcasePublicProductCatalogRowRpc,
    LaunchShowcasePublicProductCatalogSort,
    LaunchShowcasePublicProductTagRowRpc,
    LaunchShowcaseSku,
    LaunchShowcaseEntryRow,
    LaunchShowcaseProductProfileJoin,
    LaunchShowcaseMediaKind,
    LaunchShowcaseNoteDetailRow,
    LaunchShowcaseNoteRating,
    LaunchShowcaseNoteRow,
    LaunchShowcasePlatform,
    LaunchShowcasePostGroupRow,
    LaunchShowcasePostRow,
    LaunchShowcasePostSource,
    LaunchShowcaseOrganizationEntitlementsRow,
    LaunchShowcaseBundledSku,
    LaunchShowcaseClaimPrefill,
    LaunchShowcaseClaimRow,
    LaunchShowcaseEntryPreviewShareSettings,
    LaunchShowcaseProductReviewReplyRow,
    LaunchShowcaseProductReviewRow,
    LaunchShowcaseProductUpdateCommentRow,
    LaunchShowcaseProductUpdateMetricsSnapshot,
    LaunchShowcaseProductUpdateRow,
    LaunchShowcasePublicUserBriefRow,
    LaunchShowcaseQualifyingNoteEvidence,
    LaunchShowcaseQualifyingRatingEvidence,
    ShowcasePostMetrics,
    ShowcasePostSnapshotTarget,
} from "../data/types/launchShowcaseTypes";
import { DatabaseError } from "../errors/InfraError";
import { FREE_LAUNCH_SLOT_STATUSES } from "../utils/launchShowcase/launchShowcaseLimits";

const ENTRIES = "launch_showcase_entries";
const GROUPS = "launch_showcase_post_groups";
const POSTS = "launch_showcase_posts";
const SNAPSHOTS = "launch_showcase_metric_snapshots";
const ENTITLEMENTS = "launch_showcase_organization_entitlements";
const PROFILE_INTEGRATIONS = "launch_showcase_profile_integrations";
const NOTES = "launch_showcase_notes";
const FOLLOWS = "launch_showcase_follows";
const PROFILES_TABLE = "auto_launch_product_profiles";
const CLAIMS = "launch_showcase_claims";
const PRODUCT_REVIEWS = "launch_showcase_product_reviews";
const PRODUCT_REVIEW_REPLIES = "launch_showcase_product_review_replies";
const PRODUCT_REVIEW_REPORTS = "launch_showcase_product_review_reports";
const PRODUCT_UPDATES = "launch_showcase_product_updates";
const PRODUCT_UPDATE_LIKES = "launch_showcase_product_update_likes";
const PRODUCT_UPDATE_COMMENTS = "launch_showcase_product_update_comments";
const PRODUCT_UPDATE_COMMENT_LIKES = "launch_showcase_product_update_comment_likes";
const USERS_TABLE = "users";

const PRODUCT_UPDATE_COLS =
    "id, entry_id, author_user_id, title, body, metrics_snapshot, deleted_at, created_at, updated_at";
const PRODUCT_UPDATE_COMMENT_COLS =
    "id, update_id, author_user_id, parent_comment_id, body, deleted_at, created_at, updated_at";

const ORGS_TABLE = "organizations";

const ENTRY_COLS =
    "id, organization_id, product_profile_id, slug, status, launch_sku, target_launch_sku, approved_at, review_queued_at, dofollow_override, submit_gate_waived, top3_dofollow_grace_until, draft_lead_post_url, draft_integration_id, draft_updated_at, created_by_user_id, last_rejection_reason, last_rejected_at, last_rejected_by_user_id";

const PREVIEW_SHARE_COLS =
    "preview_share_enabled, preview_share_token_hash, preview_share_rotated_at";
const NOTE_COLS =
    "id, post_group_id, body, prompt_key, question_text, author_user_id, author_product_profile_id, created_at";
const RATINGS = "launch_showcase_note_ratings";
const PROFILE_COLS = "id, name, tagline, description, website_url, logo_url, profile_data";
const GATE_EVIDENCE_ENTRY_COLS =
    "organization_id, status, slug, product_profile:auto_launch_product_profiles(name)";
const GATE_EVIDENCE_NOTE_SNIPPET_MAX = 200;
const GROUP_COLS = "id, entry_id, scheduler_post_group, on_chart, published_at";
const POST_COLS =
    "id, post_group_id, integration_id, external_id, post_id, source, media_kind, platform, title, caption, post_url, published_at, preview_storage_key";

type GateEvidenceEntryJoin = {
    organization_id: string;
    status: string;
    slug?: string;
    product_profile?: { name: string | null } | { name: string | null }[] | null;
};

function parseGateEvidenceChartEntry(
    entryJoin: GateEvidenceEntryJoin | GateEvidenceEntryJoin[] | undefined,
    organizationId: string
): { slug: string; productName: string | null } | null {
    const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
    if (!entry || entry.organization_id === organizationId || entry.status !== "approved") {
        return null;
    }
    const profileJoin = entry.product_profile;
    const profile = Array.isArray(profileJoin) ? profileJoin[0] : profileJoin;
    const slug = typeof entry.slug === "string" ? entry.slug.trim() : "";
    if (!slug) return null;
    return { slug, productName: profile?.name ?? null };
}

function gateEvidenceNoteSnippet(body: string): string {
    const trimmed = body.trim();
    if (trimmed.length <= GATE_EVIDENCE_NOTE_SNIPPET_MAX) {
        return trimmed;
    }
    return `${trimmed.slice(0, GATE_EVIDENCE_NOTE_SNIPPET_MAX)}…`;
}

export class LaunchShowcaseRepository {
    constructor(private readonly supabase: SupabaseClient) {}

    async getOrganizationEntitlements(
        organizationId: string
    ): Promise<LaunchShowcaseOrganizationEntitlementsRow | null> {
        const { data, error } = await this.supabase
            .from(ENTITLEMENTS)
            .select(
                "organization_id, bundled_launch_sku, bundled_launch_grant_consumed, credit_balance, extra_slot_expires_at, default_import_product_profile_id"
            )
            .eq("organization_id", organizationId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load launch showcase entitlements", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
        return (data as LaunchShowcaseOrganizationEntitlementsRow | null) ?? null;
    }

    async ensureOrganizationEntitlements(organizationId: string): Promise<LaunchShowcaseOrganizationEntitlementsRow> {
        const existing = await this.getOrganizationEntitlements(organizationId);
        if (existing) return existing;
        const { data, error } = await this.supabase
            .from(ENTITLEMENTS)
            .insert({ organization_id: organizationId })
            .select(
                "organization_id, bundled_launch_sku, bundled_launch_grant_consumed, credit_balance, extra_slot_expires_at, default_import_product_profile_id"
            )
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to create launch showcase entitlements", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
        return data as LaunchShowcaseOrganizationEntitlementsRow;
    }

    async tryGrantBundledLaunchSku(
        organizationId: string,
        sku: LaunchShowcaseBundledSku
    ): Promise<boolean> {
        await this.ensureOrganizationEntitlements(organizationId);
        const { data, error } = await this.supabase
            .from(ENTITLEMENTS)
            .update({
                bundled_launch_sku: sku,
                updated_at: new Date().toISOString(),
            })
            .eq("organization_id", organizationId)
            .is("bundled_launch_sku", null)
            .eq("bundled_launch_grant_consumed", false)
            .select("organization_id")
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to grant bundled launch SKU", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
        return Boolean(data);
    }

    async markBundledLaunchGrantConsumed(organizationId: string): Promise<void> {
        const { error } = await this.supabase
            .from(ENTITLEMENTS)
            .update({
                bundled_launch_grant_consumed: true,
                updated_at: new Date().toISOString(),
            })
            .eq("organization_id", organizationId);
        if (error) {
            throw new DatabaseError("Failed to mark bundled launch grant consumed", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
    }

    async addCreditBalance(organizationId: string, credits: number): Promise<number> {
        if (credits <= 0) return (await this.ensureOrganizationEntitlements(organizationId)).credit_balance;
        const row = await this.ensureOrganizationEntitlements(organizationId);
        const next = row.credit_balance + credits;
        const { data, error } = await this.supabase
            .from(ENTITLEMENTS)
            .update({ credit_balance: next, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId)
            .select("credit_balance")
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to add launch showcase credits", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
        return (data as { credit_balance: number }).credit_balance;
    }

    async tryConsumeCredits(organizationId: string, amount: number): Promise<boolean> {
        if (amount <= 0) return true;
        const row = await this.ensureOrganizationEntitlements(organizationId);
        if (row.credit_balance < amount) return false;
        const next = row.credit_balance - amount;
        const { data, error } = await this.supabase
            .from(ENTITLEMENTS)
            .update({ credit_balance: next, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId)
            .eq("credit_balance", row.credit_balance)
            .select("credit_balance")
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to consume launch showcase credits", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
        return Boolean(data);
    }

    async grantExtraSlotFromCredit(organizationId: string, nowMs: number = Date.now()): Promise<void> {
        const row = await this.ensureOrganizationEntitlements(organizationId);
        const current =
            row.extra_slot_expires_at && !Number.isNaN(Date.parse(row.extra_slot_expires_at))
                ? Date.parse(row.extra_slot_expires_at)
                : nowMs;
        const base = Math.max(current, nowMs);
        const expiresAt = new Date(base + 30 * 24 * 60 * 60 * 1000).toISOString();
        const { error } = await this.supabase
            .from(ENTITLEMENTS)
            .update({ extra_slot_expires_at: expiresAt, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId);
        if (error) {
            throw new DatabaseError("Failed to extend launch showcase extra slot", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
    }

    async countPostGroupsForEntry(entryId: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(GROUPS)
            .select("id", { count: "exact", head: true })
            .eq("entry_id", entryId);
        if (error) {
            throw new DatabaseError("Failed to count showcase post groups", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        return count ?? 0;
    }

    async countPostGroupsCreatedSince(entryId: string, sinceIso: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(GROUPS)
            .select("id", { count: "exact", head: true })
            .eq("entry_id", entryId)
            .gte("created_at", sinceIso);
        if (error) {
            throw new DatabaseError("Failed to count recent showcase post groups", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        return count ?? 0;
    }

    async organizationHasApprovedEntry(organizationId: string): Promise<boolean> {
        const { count, error } = await this.supabase
            .from(ENTRIES)
            .select("id", { count: "exact", head: true })
            .eq("organization_id", organizationId)
            .eq("status", "approved");
        if (error) {
            throw new DatabaseError("Failed to count approved showcase entries", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (count ?? 0) > 0;
    }

    async countFreeLaunchEntriesForOrganization(organizationId: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(ENTRIES)
            .select("id", { count: "exact", head: true })
            .eq("organization_id", organizationId)
            .eq("launch_sku", "free")
            .in("status", FREE_LAUNCH_SLOT_STATUSES);
        if (error) {
            throw new DatabaseError("Failed to count free launch showcase entries", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return count ?? 0;
    }

    async findFreeLaunchConsumingEntry(
        organizationId: string
    ): Promise<Pick<LaunchShowcaseEntryRow, "id" | "slug"> | null> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select("id, slug")
            .eq("organization_id", organizationId)
            .eq("launch_sku", "free")
            .in("status", FREE_LAUNCH_SLOT_STATUSES)
            .order("review_queued_at", { ascending: true, nullsFirst: false })
            .limit(1)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load free launch showcase entry", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data as Pick<LaunchShowcaseEntryRow, "id" | "slug"> | null) ?? null;
    }

    async listApprovedEntriesForIntegration(integrationId: string): Promise<LaunchShowcaseEntryRow[]> {
        const { data: links, error: linkErr } = await this.supabase
            .from(PROFILE_INTEGRATIONS)
            .select("product_profile_id")
            .eq("integration_id", integrationId);
        if (linkErr) {
            throw new DatabaseError("Failed to load showcase profile integrations", {
                cause: linkErr as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PROFILE_INTEGRATIONS },
            });
        }
        const profileIds = [...new Set((links ?? []).map((r: { product_profile_id: string }) => r.product_profile_id))];
        if (profileIds.length === 0) return [];

        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("status", "approved")
            .in("product_profile_id", profileIds)
            .order("approved_at", { ascending: true });
        if (error) {
            throw new DatabaseError("Failed to list approved showcase entries", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data ?? []) as LaunchShowcaseEntryRow[];
    }

    async findPostGroupById(postGroupId: string): Promise<LaunchShowcasePostGroupRow | null> {
        const { data, error } = await this.supabase
            .from(GROUPS)
            .select(GROUP_COLS)
            .eq("id", postGroupId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase post group", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        return (data as LaunchShowcasePostGroupRow | null) ?? null;
    }

    async findPostGroupBySchedulerGroup(
        entryId: string,
        schedulerPostGroup: string
    ): Promise<LaunchShowcasePostGroupRow | null> {
        const { data, error } = await this.supabase
            .from(GROUPS)
            .select(GROUP_COLS)
            .eq("entry_id", entryId)
            .eq("scheduler_post_group", schedulerPostGroup)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase post group", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        return (data as LaunchShowcasePostGroupRow | null) ?? null;
    }

    async countOnChartGroups(entryId: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(GROUPS)
            .select("id", { count: "exact", head: true })
            .eq("entry_id", entryId)
            .eq("on_chart", true);
        if (error) {
            throw new DatabaseError("Failed to count showcase chart groups", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        return count ?? 0;
    }

    async insertPostGroup(input: {
        entryId: string;
        schedulerPostGroup: string | null;
        onChart: boolean;
        publishedAt: string;
    }): Promise<LaunchShowcasePostGroupRow> {
        const { data, error } = await this.supabase
            .from(GROUPS)
            .insert({
                entry_id: input.entryId,
                scheduler_post_group: input.schedulerPostGroup,
                on_chart: input.onChart,
                published_at: input.publishedAt,
            })
            .select(GROUP_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to insert showcase post group", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: GROUPS },
            });
        }
        return data as LaunchShowcasePostGroupRow;
    }

    async enforceConcurrentChartCap(entryId: string, cap: number): Promise<void> {
        if (cap < 1) return;
        const { data, error } = await this.supabase
            .from(GROUPS)
            .select("id, published_at")
            .eq("entry_id", entryId)
            .eq("on_chart", true)
            .order("published_at", { ascending: true });
        if (error) {
            throw new DatabaseError("Failed to list on-chart groups for cap enforcement", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        const rows = (data ?? []) as { id: string }[];
        if (rows.length <= cap) return;
        const dropIds = rows.slice(0, rows.length - cap).map((r) => r.id);
        const { error: updErr } = await this.supabase.from(GROUPS).update({ on_chart: false }).in("id", dropIds);
        if (updErr) {
            throw new DatabaseError("Failed to demote showcase groups past slot cap", {
                cause: updErr as unknown as Error,
                operation: "update",
                resource: { type: "table", name: GROUPS },
            });
        }
    }

    async upsertShowcasePost(input: {
        postGroupId: string;
        integrationId: string;
        externalId: string;
        postId: string | null;
        source: LaunchShowcasePostSource;
        mediaKind: LaunchShowcaseMediaKind;
        platform: LaunchShowcasePlatform;
        title: string | null;
        caption: string | null;
        postUrl: string;
        publishedAt: string;
        previewStorageKey?: string | null;
    }): Promise<LaunchShowcasePostRow> {
        const row: Record<string, unknown> = {
            post_group_id: input.postGroupId,
            integration_id: input.integrationId,
            external_id: input.externalId,
            post_id: input.postId,
            source: input.source,
            media_kind: input.mediaKind,
            platform: input.platform,
            title: input.title,
            caption: input.caption,
            post_url: input.postUrl,
            published_at: input.publishedAt,
        };
        if (input.previewStorageKey !== undefined) {
            row.preview_storage_key = input.previewStorageKey;
        }
        const { data, error } = await this.supabase
            .from(POSTS)
            .upsert(row, { onConflict: "integration_id,external_id" })
            .select(POST_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to upsert showcase post", {
                cause: error as unknown as Error,
                operation: "upsert",
                resource: { type: "table", name: POSTS },
            });
        }
        return data as LaunchShowcasePostRow;
    }

    async updateShowcasePostPreviewKey(showcasePostId: string, previewStorageKey: string): Promise<LaunchShowcasePostRow> {
        const key = previewStorageKey.trim();
        if (!key) {
            throw new DatabaseError("Preview storage key is required", {
                operation: "update",
                resource: { type: "table", name: POSTS },
            });
        }
        const { data, error } = await this.supabase
            .from(POSTS)
            .update({ preview_storage_key: key })
            .eq("id", showcasePostId)
            .select(POST_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to update showcase post preview key", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: POSTS },
            });
        }
        return data as LaunchShowcasePostRow;
    }

    async deleteShowcasePostById(showcasePostId: string): Promise<void> {
        const { error } = await this.supabase.from(POSTS).delete().eq("id", showcasePostId);
        if (error) {
            throw new DatabaseError("Failed to delete showcase post", {
                cause: error as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: POSTS },
            });
        }
    }

    async deletePostGroupById(postGroupId: string): Promise<void> {
        const { error } = await this.supabase.from(GROUPS).delete().eq("id", postGroupId);
        if (error) {
            throw new DatabaseError("Failed to delete showcase post group", {
                cause: error as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: GROUPS },
            });
        }
    }

    async findShowcasePostById(showcasePostId: string): Promise<LaunchShowcasePostRow | null> {
        const { data, error } = await this.supabase
            .from(POSTS)
            .select(POST_COLS)
            .eq("id", showcasePostId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase post", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: POSTS },
            });
        }
        return (data as LaunchShowcasePostRow | null) ?? null;
    }

    async findShowcasePostBySchedulerPostId(postId: string): Promise<LaunchShowcasePostRow | null> {
        const { data, error } = await this.supabase.from(POSTS).select(POST_COLS).eq("post_id", postId).maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase post by scheduler id", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: POSTS },
            });
        }
        return (data as LaunchShowcasePostRow | null) ?? null;
    }

    async findShowcasePostByIntegrationExternal(
        integrationId: string,
        externalId: string
    ): Promise<LaunchShowcasePostRow | null> {
        const ext = externalId.trim();
        if (!ext) return null;
        const { data, error } = await this.supabase
            .from(POSTS)
            .select(POST_COLS)
            .eq("integration_id", integrationId)
            .eq("external_id", ext)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase post by integration and external id", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: POSTS },
            });
        }
        return (data as LaunchShowcasePostRow | null) ?? null;
    }

    /**
     * Removes chart rows that have no showcase posts and no community notes (e.g. after re-import moved the post).
     */
    async deleteEmptyPostGroupsForEntry(
        entryId: string,
        options?: { keepPostGroupIds?: string[] }
    ): Promise<number> {
        const groups = await this.listPostGroupsForEntry(entryId);
        if (groups.length === 0) return 0;

        const keep = new Set(options?.keepPostGroupIds ?? []);
        const candidateIds = groups.map((g) => g.id).filter((id) => !keep.has(id));
        if (candidateIds.length === 0) return 0;

        const posts = await this.listPostsForPostGroups(candidateIds);
        const groupsWithPosts = new Set(posts.map((p) => p.post_group_id));
        const emptyIds = candidateIds.filter((id) => !groupsWithPosts.has(id));
        if (emptyIds.length === 0) return 0;

        const { data: noteRows, error: noteError } = await this.supabase
            .from(NOTES)
            .select("post_group_id")
            .in("post_group_id", emptyIds);
        if (noteError) {
            throw new DatabaseError("Failed to check showcase notes for empty post groups", {
                cause: noteError as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        const groupsWithNotes = new Set(
            (noteRows ?? []).map((row: { post_group_id: string }) => row.post_group_id)
        );
        const deleteIds = emptyIds.filter((id) => !groupsWithNotes.has(id));
        if (deleteIds.length === 0) return 0;

        const { error: deleteError } = await this.supabase
            .from(GROUPS)
            .delete()
            .eq("entry_id", entryId)
            .in("id", deleteIds);
        if (deleteError) {
            throw new DatabaseError("Failed to delete empty showcase post groups", {
                cause: deleteError as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: GROUPS },
            });
        }
        return deleteIds.length;
    }

    async upsertMetricSnapshot(
        showcasePostId: string,
        snapshotDate: string,
        metrics: ShowcasePostMetrics
    ): Promise<void> {
        const { error } = await this.supabase.from(SNAPSHOTS).upsert(
            {
                showcase_post_id: showcasePostId,
                snapshot_date: snapshotDate,
                view_count: metrics.viewCount,
                like_count: metrics.likeCount,
                comment_count: metrics.commentCount,
                share_count: metrics.shareCount,
            },
            { onConflict: "showcase_post_id,snapshot_date" }
        );
        if (error) {
            throw new DatabaseError("Failed to upsert showcase metric snapshot", {
                cause: error as unknown as Error,
                operation: "upsert",
                resource: { type: "table", name: SNAPSHOTS },
            });
        }
    }

    async hasSnapshotForDate(showcasePostId: string, snapshotDate: string): Promise<boolean> {
        const { data, error } = await this.supabase
            .from(SNAPSHOTS)
            .select("id")
            .eq("showcase_post_id", showcasePostId)
            .eq("snapshot_date", snapshotDate)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to check showcase snapshot", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: SNAPSHOTS },
            });
        }
        return data != null;
    }

    async listPostsNeedingDailySnapshot(
        snapshotDate: string,
        platforms: LaunchShowcasePlatform[]
    ): Promise<ShowcasePostSnapshotTarget[]> {
        const { data: snapRows, error: snapErr } = await this.supabase
            .from(SNAPSHOTS)
            .select("showcase_post_id")
            .eq("snapshot_date", snapshotDate);
        if (snapErr) {
            throw new DatabaseError("Failed to list showcase snapshots for date", {
                cause: snapErr as unknown as Error,
                operation: "select",
                resource: { type: "table", name: SNAPSHOTS },
            });
        }
        const alreadySnapshotted = new Set(
            (snapRows ?? []).map((r: { showcase_post_id: string }) => r.showcase_post_id)
        );

        const { data, error } = await this.supabase
            .from(POSTS)
            .select(
                `${POST_COLS}, launch_showcase_post_groups!inner(entry_id, launch_showcase_entries!inner(organization_id, status)), integrations(provider_identifier)`
            )
            .in("platform", platforms);
        if (error) {
            throw new DatabaseError("Failed to list showcase posts for snapshot refresh", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: POSTS },
            });
        }

        const out: ShowcasePostSnapshotTarget[] = [];
        for (const raw of data ?? []) {
            if (alreadySnapshotted.has(raw.id)) continue;
            const groupJoin = raw.launch_showcase_post_groups as
                | {
                      entry_id: string;
                      launch_showcase_entries: { organization_id: string; status: string } | { organization_id: string; status: string }[];
                  }
                | {
                      entry_id: string;
                      launch_showcase_entries: { organization_id: string; status: string } | { organization_id: string; status: string }[];
                  }[]
                | null;
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            if (!group) continue;
            const entryJoin = group.launch_showcase_entries;
            const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
            if (!entry || entry.status !== "approved") continue;
            const integrationJoin = raw.integrations as { provider_identifier: string } | { provider_identifier: string }[] | null;
            const integration = Array.isArray(integrationJoin) ? integrationJoin[0] : integrationJoin;
            const provider = integration?.provider_identifier ?? "";
            out.push({
                id: raw.id,
                post_group_id: raw.post_group_id,
                integration_id: raw.integration_id,
                external_id: raw.external_id,
                post_id: raw.post_id,
                source: raw.source,
                media_kind: raw.media_kind,
                platform: raw.platform,
                title: raw.title,
                caption: raw.caption,
                post_url: raw.post_url,
                published_at: raw.published_at,
                preview_storage_key: raw.preview_storage_key ?? null,
                organization_id: entry.organization_id,
                entry_id: group.entry_id,
                provider_identifier: provider,
            });
        }
        return out;
    }

    async listChartRows(input: {
        windowDays: number;
        tab: LaunchShowcaseChartTab;
        platform: LaunchShowcasePlatform | null;
        search: string | null;
        limit: number;
        offset: number;
    }): Promise<LaunchShowcaseChartRowRpc[]> {
        const { data, error } = await this.supabase.rpc("list_launch_showcase_chart_rows", {
            p_window_days: input.windowDays,
            p_tab: input.tab,
            p_platform: input.platform,
            p_search: input.search,
            p_limit: input.limit,
            p_offset: input.offset,
        });
        if (error) {
            throw new DatabaseError("Failed to list launch showcase chart rows", {
                cause: error as unknown as Error,
                operation: "rpc:list_launch_showcase_chart_rows",
                resource: { type: "function", name: "list_launch_showcase_chart_rows" },
            });
        }
        return (data ?? []) as LaunchShowcaseChartRowRpc[];
    }

    async listPublicProductCatalog(input: {
        search: string | null;
        tagSlug: string | null;
        launchSku: LaunchShowcaseSku | null;
        sort: LaunchShowcasePublicProductCatalogSort;
        limit: number;
        offset: number;
    }): Promise<LaunchShowcasePublicProductCatalogRowRpc[]> {
        const { data, error } = await this.supabase.rpc("list_launch_showcase_public_products", {
            p_search: input.search,
            p_tag_slug: input.tagSlug,
            p_launch_sku: input.launchSku,
            p_sort: input.sort,
            p_limit: input.limit,
            p_offset: input.offset,
        });
        if (error) {
            throw new DatabaseError("Failed to list launch showcase public products", {
                cause: error as unknown as Error,
                operation: "rpc:list_launch_showcase_public_products",
                resource: { type: "function", name: "list_launch_showcase_public_products" },
            });
        }
        return (data ?? []) as LaunchShowcasePublicProductCatalogRowRpc[];
    }

    async listPublicProductTags(limit: number): Promise<LaunchShowcasePublicProductTagRowRpc[]> {
        const { data, error } = await this.supabase.rpc("list_launch_showcase_public_product_tags", {
            p_limit: limit,
        });
        if (error) {
            throw new DatabaseError("Failed to list launch showcase public product tags", {
                cause: error as unknown as Error,
                operation: "rpc:list_launch_showcase_public_product_tags",
                resource: { type: "function", name: "list_launch_showcase_public_product_tags" },
            });
        }
        return (data ?? []) as LaunchShowcasePublicProductTagRowRpc[];
    }

    async listPostsForPostGroups(postGroupIds: string[]): Promise<LaunchShowcasePostRow[]> {
        if (postGroupIds.length === 0) return [];
        const { data, error } = await this.supabase.from(POSTS).select(POST_COLS).in("post_group_id", postGroupIds);
        if (error) {
            throw new DatabaseError("Failed to list showcase posts for chart groups", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: POSTS },
            });
        }
        return (data ?? []) as LaunchShowcasePostRow[];
    }

    async listNotesByIds(noteIds: string[]): Promise<LaunchShowcaseNoteRow[]> {
        if (noteIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(NOTES)
            .select(NOTE_COLS)
            .in("id", noteIds);
        if (error) {
            throw new DatabaseError("Failed to load showcase notes for chart", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        return (data ?? []) as LaunchShowcaseNoteRow[];
    }

    async findEntryBySlug(slug: string): Promise<LaunchShowcaseEntryRow | null> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("slug", slug)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase entry by slug", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data as LaunchShowcaseEntryRow | null) ?? null;
    }

    async mapOrganizationIdByEntryIds(entryIds: string[]): Promise<Map<string, string>> {
        const unique = [...new Set(entryIds.filter((id) => id.length > 0))];
        if (unique.length === 0) return new Map();
        const { data, error } = await this.supabase
            .from("launch_showcase_entries")
            .select("id, organization_id")
            .in("id", unique);
        if (error) {
            throw new DatabaseError("Failed to resolve showcase entry organizations", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: "launch_showcase_entries" },
            });
        }
        const map = new Map<string, string>();
        for (const row of data ?? []) {
            const id = (row as { id: string; organization_id: string }).id;
            const organizationId = (row as { id: string; organization_id: string }).organization_id;
            if (id && organizationId) map.set(id, organizationId);
        }
        return map;
    }

    async findEntryById(entryId: string): Promise<LaunchShowcaseEntryRow | null> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("id", entryId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase entry", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data as LaunchShowcaseEntryRow | null) ?? null;
    }

    async isSlugTaken(slug: string, excludeEntryId?: string): Promise<boolean> {
        let q = this.supabase.from(ENTRIES).select("id", { count: "exact", head: true }).eq("slug", slug);
        if (excludeEntryId) {
            q = q.neq("id", excludeEntryId);
        }
        const { count, error } = await q;
        if (error) {
            throw new DatabaseError("Failed to check showcase slug", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (count ?? 0) > 0;
    }

    async listEntriesForOrganization(organizationId: string): Promise<LaunchShowcaseEntryRow[]> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("organization_id", organizationId)
            .order("created_at", { ascending: false });
        if (error) {
            throw new DatabaseError("Failed to list showcase entries", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data ?? []) as LaunchShowcaseEntryRow[];
    }

    async listEntriesForAdminReview(statuses: LaunchShowcaseEntryRow["status"][]): Promise<
        (LaunchShowcaseEntryRow & { product_profile: LaunchShowcaseProductProfileJoin | null })[]
    > {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(`${ENTRY_COLS}, product_profile:${PROFILES_TABLE}(${PROFILE_COLS})`)
            .in("status", statuses)
            .order("updated_at", { ascending: true });
        if (error) {
            throw new DatabaseError("Failed to list showcase entries for admin", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data ?? []).map((row) => {
            const profileJoin = row.product_profile;
            const product_profile = Array.isArray(profileJoin)
                ? (profileJoin[0] ?? null)
                : (profileJoin ?? null);
            return { ...row, product_profile } as LaunchShowcaseEntryRow & {
                product_profile: LaunchShowcaseProductProfileJoin | null;
            };
        });
    }

    async getProductProfileForEntry(productProfileId: string): Promise<LaunchShowcaseProductProfileJoin | null> {
        const { data, error } = await this.supabase
            .from(PROFILES_TABLE)
            .select(PROFILE_COLS)
            .eq("id", productProfileId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load product profile for showcase", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PROFILES_TABLE },
            });
        }
        return (data as LaunchShowcaseProductProfileJoin | null) ?? null;
    }

    async updateEntryLaunchSku(input: {
        entryId: string;
        organizationId: string;
        launchSku: LaunchShowcaseEntryRow["launch_sku"];
    }): Promise<LaunchShowcaseEntryRow> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .update({
                launch_sku: input.launchSku,
                target_launch_sku: input.launchSku,
                updated_at: new Date().toISOString(),
            })
            .eq("id", input.entryId)
            .eq("organization_id", input.organizationId)
            .select(ENTRY_COLS)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to update showcase entry launch SKU", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
        if (!data) {
            throw new DatabaseError("Showcase entry not found for launch SKU update", {
                statusCode: 404,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
                metadata: { entryId: input.entryId, organizationId: input.organizationId },
            });
        }
        return data as LaunchShowcaseEntryRow;
    }

    async upsertEntry(input: {
        id?: string;
        organizationId: string;
        productProfileId: string;
        slug: string;
        launchSku: LaunchShowcaseEntryRow["launch_sku"];
        targetLaunchSku: LaunchShowcaseEntryRow["target_launch_sku"];
        createdByUserId: string | null;
        draftLeadPostUrl?: string | null;
        draftIntegrationId?: string | null;
        /** When set, updates submit-wizard draft columns on the entry (null clears). */
        updateSubmitDraft?: boolean;
    }): Promise<LaunchShowcaseEntryRow> {
        const payload: Record<string, unknown> = {
            organization_id: input.organizationId,
            product_profile_id: input.productProfileId,
            slug: input.slug,
            launch_sku: input.launchSku,
            target_launch_sku: input.targetLaunchSku,
            created_by_user_id: input.createdByUserId,
            updated_at: new Date().toISOString(),
        };
        if (input.updateSubmitDraft) {
            const draftLeadPostUrl = input.draftLeadPostUrl?.trim() || null;
            const draftIntegrationId = input.draftIntegrationId?.trim() || null;
            payload.draft_lead_post_url = draftLeadPostUrl;
            payload.draft_integration_id = draftIntegrationId;
            payload.draft_updated_at =
                draftLeadPostUrl || draftIntegrationId ? new Date().toISOString() : null;
        }
        const { data, error } = input.id
            ? await this.supabase.from(ENTRIES).update(payload).eq("id", input.id).select(ENTRY_COLS).single()
            : await this.supabase
                  .from(ENTRIES)
                  .insert({ ...payload, status: "draft" })
                  .select(ENTRY_COLS)
                  .single();
        if (error || !data) {
            throw new DatabaseError("Failed to save showcase entry", {
                cause: error as unknown as Error,
                operation: input.id ? "update" : "insert",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return data as LaunchShowcaseEntryRow;
    }

    async deleteEntry(entryId: string): Promise<void> {
        const { error } = await this.supabase.from(ENTRIES).delete().eq("id", entryId);
        if (error) {
            throw new DatabaseError("Failed to delete showcase entry", {
                cause: error as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: ENTRIES },
            });
        }
    }

    async setEntryStatus(
        entryId: string,
        status: LaunchShowcaseEntryRow["status"],
        approvedAt?: string | null
    ): Promise<LaunchShowcaseEntryRow> {
        const patch: Record<string, unknown> = {
            status,
            updated_at: new Date().toISOString(),
        };
        if (approvedAt !== undefined) {
            patch.approved_at = approvedAt;
        }
        if (status === "queued") {
            patch.review_queued_at = new Date().toISOString();
            patch.draft_lead_post_url = null;
            patch.draft_integration_id = null;
            patch.draft_updated_at = null;
        }
        if (status === "approved") {
            patch.last_rejection_reason = null;
            patch.last_rejected_at = null;
            patch.last_rejected_by_user_id = null;
        }
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .update(patch)
            .eq("id", entryId)
            .select(ENTRY_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to update showcase entry status", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return data as LaunchShowcaseEntryRow;
    }

    async setEntryReviewRejection(
        entryId: string,
        params: { reason: string; rejectedByUserId: string }
    ): Promise<LaunchShowcaseEntryRow> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .update({
                last_rejection_reason: params.reason.trim(),
                last_rejected_at: new Date().toISOString(),
                last_rejected_by_user_id: params.rejectedByUserId,
                updated_at: new Date().toISOString(),
            })
            .eq("id", entryId)
            .select(ENTRY_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to persist showcase entry rejection", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return data as LaunchShowcaseEntryRow;
    }

    async replaceProfileIntegrations(
        productProfileId: string,
        integrationIds: string[],
        claimedByUserId: string | null
    ): Promise<void> {
        const { error: delErr } = await this.supabase
            .from(PROFILE_INTEGRATIONS)
            .delete()
            .eq("product_profile_id", productProfileId);
        if (delErr) {
            throw new DatabaseError("Failed to clear profile integrations", {
                cause: delErr as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: PROFILE_INTEGRATIONS },
            });
        }
        if (integrationIds.length === 0) return;
        const now = new Date().toISOString();
        const rows = integrationIds.map((integrationId) => ({
            product_profile_id: productProfileId,
            integration_id: integrationId,
            claimed_by_user_id: claimedByUserId,
            claimed_at: now,
        }));
        const { error } = await this.supabase.from(PROFILE_INTEGRATIONS).insert(rows);
        if (error) {
            throw new DatabaseError("Failed to claim profile integrations", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: PROFILE_INTEGRATIONS },
            });
        }
    }

    async listProfileIntegrationIds(productProfileId: string): Promise<string[]> {
        const { data, error } = await this.supabase
            .from(PROFILE_INTEGRATIONS)
            .select("integration_id")
            .eq("product_profile_id", productProfileId);
        if (error) {
            throw new DatabaseError("Failed to list profile integrations", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PROFILE_INTEGRATIONS },
            });
        }
        return (data ?? []).map((r: { integration_id: string }) => r.integration_id);
    }

    async listPostGroupsForEntry(entryId: string): Promise<LaunchShowcasePostGroupRow[]> {
        const { data, error } = await this.supabase
            .from(GROUPS)
            .select(GROUP_COLS)
            .eq("entry_id", entryId)
            .order("published_at", { ascending: false });
        if (error) {
            throw new DatabaseError("Failed to list showcase post groups", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        return (data ?? []) as LaunchShowcasePostGroupRow[];
    }

    async userHasFollowOutsideOrganization(userId: string, organizationId: string): Promise<boolean> {
        const { data, error } = await this.supabase
            .from(FOLLOWS)
            .select("id, launch_showcase_entries!inner(organization_id, status)")
            .eq("user_id", userId);
        if (error) {
            throw new DatabaseError("Failed to check showcase follows", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: FOLLOWS },
            });
        }
        for (const row of data ?? []) {
            const join = row.launch_showcase_entries as
                | { organization_id: string; status: string }
                | { organization_id: string; status: string }[];
            const entry = Array.isArray(join) ? join[0] : join;
            if (!entry) continue;
            if (entry.organization_id !== organizationId && entry.status === "approved") {
                return true;
            }
        }
        return false;
    }

    async getLatestReviewQueuedAtForUser(
        organizationId: string,
        userId: string,
        excludeEntryId?: string
    ): Promise<string | null> {
        let query = this.supabase
            .from(ENTRIES)
            .select("review_queued_at")
            .eq("organization_id", organizationId)
            .eq("created_by_user_id", userId)
            .not("review_queued_at", "is", null);
        if (excludeEntryId) {
            query = query.neq("id", excludeEntryId);
        }
        const { data, error } = await query;
        if (error) {
            throw new DatabaseError("Failed to resolve showcase review queue watermark", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        let latest: string | null = null;
        for (const row of data ?? []) {
            const queuedAt = row.review_queued_at;
            if (typeof queuedAt !== "string") continue;
            if (!latest || queuedAt > latest) {
                latest = queuedAt;
            }
        }
        return latest;
    }

    async userHasQualifyingNoteOutsideOrganization(userId: string, organizationId: string): Promise<boolean> {
        return this.userHasQualifyingNoteOutsideOrganizationSince(userId, organizationId, null);
    }

    async userHasQualifyingNoteOutsideOrganizationSince(
        userId: string,
        organizationId: string,
        sinceIso: string | null
    ): Promise<boolean> {
        let query = this.supabase
            .from(NOTES)
            .select(
                "id, body, created_at, launch_showcase_post_groups!inner(launch_showcase_entries!inner(organization_id, status))"
            )
            .eq("author_user_id", userId);
        if (sinceIso) {
            query = query.gt("created_at", sinceIso);
        }
        const { data, error } = await query;
        if (error) {
            throw new DatabaseError("Failed to check showcase notes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        for (const row of data ?? []) {
            if (typeof row.body !== "string" || row.body.trim().length < 20) continue;
            const groupJoin = row.launch_showcase_post_groups as
                | {
                      launch_showcase_entries:
                          | { organization_id: string; status: string }
                          | { organization_id: string; status: string }[];
                  }
                | {
                      launch_showcase_entries:
                          | { organization_id: string; status: string }
                          | { organization_id: string; status: string }[];
                  }[];
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            if (!group) continue;
            const entryJoin = group.launch_showcase_entries;
            const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
            if (!entry) continue;
            if (entry.organization_id !== organizationId && entry.status === "approved") {
                return true;
            }
        }
        return false;
    }

    async userHasQualifyingNoteOnEntrySince(
        userId: string,
        entryId: string,
        sinceIso: string | null
    ): Promise<boolean> {
        const note = await this.findLatestQualifyingNoteOnEntrySince(userId, entryId, sinceIso);
        return note != null;
    }

    async findLatestQualifyingNoteOnEntrySince(
        userId: string,
        entryId: string,
        sinceIso: string | null
    ): Promise<LaunchShowcaseQualifyingNoteEvidence | null> {
        let query = this.supabase
            .from(NOTES)
            .select(
                `id, body, created_at, post_group_id,
                launch_showcase_post_groups!inner(
                    entry_id,
                    launch_showcase_entries!inner(${GATE_EVIDENCE_ENTRY_COLS})
                )`
            )
            .eq("author_user_id", userId)
            .eq("launch_showcase_post_groups.entry_id", entryId);
        if (sinceIso) {
            query = query.gt("created_at", sinceIso);
        }
        const { data, error } = await query;
        if (error) {
            throw new DatabaseError("Failed to load showcase gate note on own entry", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        let latest: LaunchShowcaseQualifyingNoteEvidence | null = null;
        for (const row of data ?? []) {
            if (typeof row.body !== "string" || row.body.trim().length < 20) continue;
            const groupJoin = row.launch_showcase_post_groups as
                | {
                      entry_id: string;
                      launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[];
                  }
                | {
                      entry_id: string;
                      launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[];
                  }[];
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            if (!group || group.entry_id !== entryId) continue;
            const entryJoin = group.launch_showcase_entries;
            const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
            if (!entry) continue;
            const slug = typeof entry.slug === "string" ? entry.slug.trim() : "";
            if (!slug) continue;
            const profileJoin = entry.product_profile;
            const profile = Array.isArray(profileJoin) ? profileJoin[0] : profileJoin;
            const createdAt = row.created_at as string;
            if (!latest || createdAt > latest.createdAt) {
                latest = {
                    noteId: row.id as string,
                    postGroupId: row.post_group_id as string,
                    bodySnippet: gateEvidenceNoteSnippet(row.body),
                    createdAt,
                    chartEntrySlug: slug,
                    chartProductName: profile?.name ?? null,
                    onOwnListing: true,
                };
            }
        }
        return latest;
    }

    async userHasQualifyingRatingOutsideOrganizationSince(
        userId: string,
        organizationId: string,
        sinceIso: string | null
    ): Promise<boolean> {
        let query = this.supabase
            .from(RATINGS)
            .select(
                "id, created_at, launch_showcase_notes!inner(author_user_id, launch_showcase_post_groups!inner(launch_showcase_entries!inner(organization_id, status)))"
            )
            .eq("rater_user_id", userId);
        if (sinceIso) {
            query = query.gt("created_at", sinceIso);
        }
        const { data, error } = await query;
        if (error) {
            throw new DatabaseError("Failed to check showcase note ratings", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: RATINGS },
            });
        }
        for (const row of data ?? []) {
            const noteJoin = row.launch_showcase_notes as
                | {
                      author_user_id: string;
                      launch_showcase_post_groups:
                          | {
                                launch_showcase_entries:
                                    | { organization_id: string; status: string }
                                    | { organization_id: string; status: string }[];
                            }
                          | {
                                launch_showcase_entries:
                                    | { organization_id: string; status: string }
                                    | { organization_id: string; status: string }[];
                            }[];
                  }
                | {
                      author_user_id: string;
                      launch_showcase_post_groups:
                          | {
                                launch_showcase_entries:
                                    | { organization_id: string; status: string }
                                    | { organization_id: string; status: string }[];
                            }
                          | {
                                launch_showcase_entries:
                                    | { organization_id: string; status: string }
                                    | { organization_id: string; status: string }[];
                            }[];
                  }[];
            const note = Array.isArray(noteJoin) ? noteJoin[0] : noteJoin;
            if (!note || note.author_user_id === userId) continue;
            const groupJoin = note.launch_showcase_post_groups;
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            if (!group) continue;
            const entryJoin = group.launch_showcase_entries;
            const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
            if (!entry) continue;
            if (entry.organization_id !== organizationId && entry.status === "approved") {
                return true;
            }
        }
        return false;
    }

    async findLatestQualifyingNoteOutsideOrganizationSince(
        userId: string,
        organizationId: string,
        sinceIso: string | null
    ): Promise<LaunchShowcaseQualifyingNoteEvidence | null> {
        let query = this.supabase
            .from(NOTES)
            .select(
                `id, body, created_at, post_group_id,
                launch_showcase_post_groups!inner(launch_showcase_entries!inner(${GATE_EVIDENCE_ENTRY_COLS}))`
            )
            .eq("author_user_id", userId);
        if (sinceIso) {
            query = query.gt("created_at", sinceIso);
        }
        const { data, error } = await query;
        if (error) {
            throw new DatabaseError("Failed to load showcase gate note evidence", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        let latest: LaunchShowcaseQualifyingNoteEvidence | null = null;
        for (const row of data ?? []) {
            if (typeof row.body !== "string" || row.body.trim().length < 20) continue;
            const groupJoin = row.launch_showcase_post_groups as
                | { launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[] }
                | { launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[] }[];
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            const chart = parseGateEvidenceChartEntry(group?.launch_showcase_entries, organizationId);
            if (!chart) continue;
            const createdAt = row.created_at as string;
            if (!latest || createdAt > latest.createdAt) {
                latest = {
                    noteId: row.id as string,
                    postGroupId: row.post_group_id as string,
                    bodySnippet: gateEvidenceNoteSnippet(row.body),
                    createdAt,
                    chartEntrySlug: chart.slug,
                    chartProductName: chart.productName,
                };
            }
        }
        return latest;
    }

    async findLatestQualifyingRatingOutsideOrganizationSince(
        userId: string,
        organizationId: string,
        sinceIso: string | null
    ): Promise<LaunchShowcaseQualifyingRatingEvidence | null> {
        let query = this.supabase
            .from(RATINGS)
            .select(
                `note_id, rating, created_at,
                launch_showcase_notes!inner(
                    author_user_id,
                    launch_showcase_post_groups!inner(launch_showcase_entries!inner(${GATE_EVIDENCE_ENTRY_COLS}))
                )`
            )
            .eq("rater_user_id", userId);
        if (sinceIso) {
            query = query.gt("created_at", sinceIso);
        }
        const { data, error } = await query;
        if (error) {
            throw new DatabaseError("Failed to load showcase gate rating evidence", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: RATINGS },
            });
        }
        let latest: LaunchShowcaseQualifyingRatingEvidence | null = null;
        for (const row of data ?? []) {
            const noteJoin = row.launch_showcase_notes as
                | {
                      author_user_id: string;
                      launch_showcase_post_groups:
                          | { launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[] }
                          | { launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[] }[];
                  }
                | {
                      author_user_id: string;
                      launch_showcase_post_groups:
                          | { launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[] }
                          | { launch_showcase_entries: GateEvidenceEntryJoin | GateEvidenceEntryJoin[] }[];
                  }[];
            const note = Array.isArray(noteJoin) ? noteJoin[0] : noteJoin;
            if (!note || note.author_user_id === userId) continue;
            const groupJoin = note.launch_showcase_post_groups;
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            const chart = parseGateEvidenceChartEntry(group?.launch_showcase_entries, organizationId);
            if (!chart) continue;
            const createdAt = row.created_at as string;
            if (!latest || createdAt > latest.createdAt) {
                latest = {
                    noteId: row.note_id as string,
                    rating: row.rating as LaunchShowcaseNoteRating,
                    createdAt,
                    chartEntrySlug: chart.slug,
                    chartProductName: chart.productName,
                };
            }
        }
        return latest;
    }

    async listOrganizationNamesByIds(organizationIds: string[]): Promise<Map<string, string>> {
        const unique = [...new Set(organizationIds.filter(Boolean))];
        const out = new Map<string, string>();
        if (unique.length === 0) return out;
        const { data, error } = await this.supabase.from(ORGS_TABLE).select("id, name").in("id", unique);
        if (error) {
            throw new DatabaseError("Failed to load organization names for showcase admin", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ORGS_TABLE },
            });
        }
        for (const row of data ?? []) {
            out.set(row.id as string, (row.name as string) ?? "");
        }
        return out;
    }

    async listSubmitterContactsByUserIds(
        userIds: string[]
    ): Promise<Map<string, { email: string | null; displayName: string | null }>> {
        const unique = [...new Set(userIds.filter(Boolean))];
        const out = new Map<string, { email: string | null; displayName: string | null }>();
        if (unique.length === 0) return out;
        const { data, error } = await this.supabase
            .from(USERS_TABLE)
            .select("id, email, full_name, username")
            .in("id", unique);
        if (error) {
            throw new DatabaseError("Failed to load submitter contacts for showcase admin", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: USERS_TABLE },
            });
        }
        for (const row of data ?? []) {
            const email = (row.email as string | undefined)?.trim() || null;
            const fullName = (row.full_name as string | undefined)?.trim() || null;
            const username = (row.username as string | undefined)?.trim() || null;
            out.set(row.id as string, {
                email,
                displayName: fullName || username,
            });
        }
        return out;
    }

    async organizationHasQualifyingOutsideNoteSince(organizationId: string, sinceIso: string): Promise<boolean> {
        const { data, error } = await this.supabase
            .from(NOTES)
            .select(
                `id, body, created_at, author_user_id,
                launch_showcase_post_groups!inner(
                    launch_showcase_entries!inner(organization_id, status, product_profile_id)
                )`
            )
            .gte("created_at", sinceIso);
        if (error) {
            throw new DatabaseError("Failed to check showcase org notes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        const memberIds = await this.listUserIdsForOrganization(organizationId);
        const memberSet = new Set(memberIds);
        for (const row of data ?? []) {
            if (typeof row.body !== "string" || row.body.trim().length < 20) continue;
            if (!memberSet.has(row.author_user_id as string)) continue;
            const groupJoin = row.launch_showcase_post_groups as
                | {
                      launch_showcase_entries:
                          | { organization_id: string; status: string; product_profile_id: string }
                          | { organization_id: string; status: string; product_profile_id: string }[];
                  }
                | {
                      launch_showcase_entries:
                          | { organization_id: string; status: string; product_profile_id: string }
                          | { organization_id: string; status: string; product_profile_id: string }[];
                  }[];
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            if (!group) continue;
            const entryJoin = group.launch_showcase_entries;
            const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
            if (!entry || entry.status !== "approved") continue;
            if (entry.organization_id === organizationId) continue;
            return true;
        }
        return false;
    }

    async listUserIdsForOrganization(organizationId: string): Promise<string[]> {
        const { data, error } = await this.supabase
            .from("user_organizations")
            .select("user_id")
            .eq("organization_id", organizationId)
            .eq("disabled", false);
        if (error) {
            throw new DatabaseError("Failed to list organization members", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: "user_organizations" },
            });
        }
        return (data ?? []).map((r: { user_id: string }) => r.user_id);
    }

    async listOrganizationIdsForUsers(userIds: string[]): Promise<Map<string, Set<string>>> {
        const out = new Map<string, Set<string>>();
        if (userIds.length === 0) return out;
        const { data, error } = await this.supabase
            .from("user_organizations")
            .select("user_id, organization_id")
            .in("user_id", userIds)
            .eq("disabled", false);
        if (error) {
            throw new DatabaseError("Failed to load user organizations", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: "user_organizations" },
            });
        }
        for (const row of data ?? []) {
            const set = out.get(row.user_id) ?? new Set<string>();
            set.add(row.organization_id);
            out.set(row.user_id, set);
        }
        return out;
    }

    async listApprovedEntriesForDofollow(): Promise<LaunchShowcaseEntryRow[]> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("status", "approved");
        if (error) {
            throw new DatabaseError("Failed to list approved entries for dofollow", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data ?? []) as LaunchShowcaseEntryRow[];
    }

    async extendTop3DofollowGrace(entryId: string, graceUntilIso: string): Promise<void> {
        const { data: existing, error: readErr } = await this.supabase
            .from(ENTRIES)
            .select("top3_dofollow_grace_until")
            .eq("id", entryId)
            .maybeSingle();
        if (readErr) {
            throw new DatabaseError("Failed to load entry grace window", {
                cause: readErr as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        const current = existing?.top3_dofollow_grace_until as string | null | undefined;
        const next =
            current && current > graceUntilIso
                ? current
                : graceUntilIso;
        const { error } = await this.supabase
            .from(ENTRIES)
            .update({ top3_dofollow_grace_until: next, updated_at: new Date().toISOString() })
            .eq("id", entryId);
        if (error) {
            throw new DatabaseError("Failed to extend top-three dofollow grace", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
    }

    async setDofollowOverride(entryId: string, value: "follow" | "nofollow"): Promise<void> {
        const { error } = await this.supabase
            .from(ENTRIES)
            .update({ dofollow_override: value, updated_at: new Date().toISOString() })
            .eq("id", entryId);
        if (error) {
            throw new DatabaseError("Failed to set showcase dofollow override", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
    }

    async setSubmitGateWaived(entryId: string, waived: boolean): Promise<void> {
        const { error } = await this.supabase
            .from(ENTRIES)
            .update({ submit_gate_waived: waived, updated_at: new Date().toISOString() })
            .eq("id", entryId);
        if (error) {
            throw new DatabaseError("Failed to update submit gate waiver", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
    }

    async getPostGroupCommunityContext(postGroupId: string): Promise<{
        postGroupId: string;
        entryId: string;
        entryOrganizationId: string;
        entryProductProfileId: string;
        entryStatus: LaunchShowcaseEntryRow["status"];
    } | null> {
        const { data, error } = await this.supabase
            .from(GROUPS)
            .select(
                `id, entry_id, launch_showcase_entries!inner(organization_id, product_profile_id, status)`
            )
            .eq("id", postGroupId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase post group", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: GROUPS },
            });
        }
        if (!data) return null;
        const entryJoin = data.launch_showcase_entries as
            | { organization_id: string; product_profile_id: string; status: string }
            | { organization_id: string; product_profile_id: string; status: string }[];
        const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
        if (!entry) return null;
        return {
            postGroupId: data.id as string,
            entryId: data.entry_id as string,
            entryOrganizationId: entry.organization_id,
            entryProductProfileId: entry.product_profile_id,
            entryStatus: entry.status as LaunchShowcaseEntryRow["status"],
        };
    }

    async insertFollow(userId: string, entryId: string): Promise<void> {
        const { error } = await this.supabase.from(FOLLOWS).upsert(
            { user_id: userId, entry_id: entryId },
            { onConflict: "user_id,entry_id", ignoreDuplicates: true }
        );
        if (error) {
            throw new DatabaseError("Failed to follow showcase entry", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: FOLLOWS },
            });
        }
    }

    async deleteFollow(userId: string, entryId: string): Promise<void> {
        const { error } = await this.supabase.from(FOLLOWS).delete().eq("user_id", userId).eq("entry_id", entryId);
        if (error) {
            throw new DatabaseError("Failed to unfollow showcase entry", {
                cause: error as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: FOLLOWS },
            });
        }
    }

    async userFollowsEntry(userId: string, entryId: string): Promise<boolean> {
        const { data, error } = await this.supabase
            .from(FOLLOWS)
            .select("id")
            .eq("user_id", userId)
            .eq("entry_id", entryId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to check showcase follow", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: FOLLOWS },
            });
        }
        return data != null;
    }

    async listFollowedEntryIds(userId: string, entryIds: string[]): Promise<Set<string>> {
        if (entryIds.length === 0) return new Set();
        const { data, error } = await this.supabase
            .from(FOLLOWS)
            .select("entry_id")
            .eq("user_id", userId)
            .in("entry_id", entryIds);
        if (error) {
            throw new DatabaseError("Failed to list showcase follows", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: FOLLOWS },
            });
        }
        return new Set((data ?? []).map((r: { entry_id: string }) => r.entry_id));
    }

    async insertNote(input: {
        postGroupId: string;
        authorUserId: string;
        authorProductProfileId: string | null;
        promptKey: string;
        questionText: string;
        body: string;
    }): Promise<LaunchShowcaseNoteDetailRow> {
        const { data, error } = await this.supabase
            .from(NOTES)
            .insert({
                post_group_id: input.postGroupId,
                author_user_id: input.authorUserId,
                author_product_profile_id: input.authorProductProfileId,
                prompt_key: input.promptKey,
                question_text: input.questionText,
                body: input.body,
            })
            .select(NOTE_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to insert showcase note", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: NOTES },
            });
        }
        return data as LaunchShowcaseNoteDetailRow;
    }

    async findNoteById(noteId: string): Promise<LaunchShowcaseNoteDetailRow | null> {
        const { data, error } = await this.supabase.from(NOTES).select(NOTE_COLS).eq("id", noteId).maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase note", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        return (data as LaunchShowcaseNoteDetailRow | null) ?? null;
    }

    async listNotesForPostGroup(postGroupId: string): Promise<LaunchShowcaseNoteDetailRow[]> {
        const { data, error } = await this.supabase
            .from(NOTES)
            .select(NOTE_COLS)
            .eq("post_group_id", postGroupId)
            .order("created_at", { ascending: false });
        if (error) {
            throw new DatabaseError("Failed to list showcase notes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        return (data ?? []) as LaunchShowcaseNoteDetailRow[];
    }

    async listNotesForPostGroups(postGroupIds: string[]): Promise<LaunchShowcaseNoteDetailRow[]> {
        if (postGroupIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(NOTES)
            .select(NOTE_COLS)
            .in("post_group_id", postGroupIds)
            .order("created_at", { ascending: false });
        if (error) {
            throw new DatabaseError("Failed to list showcase notes for post groups", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        return (data ?? []) as LaunchShowcaseNoteDetailRow[];
    }

    async listRatingsForNotes(noteIds: string[]): Promise<
        Array<{ note_id: string; rater_user_id: string; rating: LaunchShowcaseNoteRating }>
    > {
        if (noteIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(RATINGS)
            .select("note_id, rater_user_id, rating")
            .in("note_id", noteIds);
        if (error) {
            throw new DatabaseError("Failed to load note ratings", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: RATINGS },
            });
        }
        return (data ?? []) as Array<{ note_id: string; rater_user_id: string; rating: LaunchShowcaseNoteRating }>;
    }

    async findNoteRatingForRater(
        noteId: string,
        raterUserId: string
    ): Promise<LaunchShowcaseNoteRating | null> {
        const { data, error } = await this.supabase
            .from(RATINGS)
            .select("rating")
            .eq("note_id", noteId)
            .eq("rater_user_id", raterUserId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load note rating", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: RATINGS },
            });
        }
        return (data?.rating as LaunchShowcaseNoteRating | undefined) ?? null;
    }

    async insertNoteRating(noteId: string, raterUserId: string, rating: LaunchShowcaseNoteRating): Promise<void> {
        const { error } = await this.supabase.from(RATINGS).insert({
            note_id: noteId,
            rater_user_id: raterUserId,
            rating,
        });
        if (error) {
            throw new DatabaseError("Failed to save note rating", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: RATINGS },
            });
        }
    }

    async getNoteCommunityContext(noteId: string): Promise<{
        note: LaunchShowcaseNoteDetailRow;
        entryOrganizationId: string;
        entryProductProfileId: string;
    } | null> {
        const note = await this.findNoteById(noteId);
        if (!note) return null;
        const group = await this.getPostGroupCommunityContext(note.post_group_id);
        if (!group) return null;
        return {
            note,
            entryOrganizationId: group.entryOrganizationId,
            entryProductProfileId: group.entryProductProfileId,
        };
    }

    async listOrganizationIdsForUser(userId: string): Promise<string[]> {
        const { data, error } = await this.supabase
            .from("user_organizations")
            .select("organization_id")
            .eq("user_id", userId)
            .eq("disabled", false);
        if (error) {
            throw new DatabaseError("Failed to list user organizations", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: "user_organizations" },
            });
        }
        return (data ?? []).map((r: { organization_id: string }) => r.organization_id);
    }

    async findUserIdByUsername(username: string): Promise<string | null> {
        const { data, error } = await this.supabase
            .from("users")
            .select("id")
            .eq("username", username)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to resolve username", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: "users" },
            });
        }
        return (data?.id as string | undefined) ?? null;
    }

    async findEntryBySlugForOrganization(
        slug: string,
        organizationId: string
    ): Promise<LaunchShowcaseEntryRow | null> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("slug", slug)
            .eq("organization_id", organizationId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase entry", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data as LaunchShowcaseEntryRow | null) ?? null;
    }

    async setDefaultImportProductProfile(
        organizationId: string,
        productProfileId: string | null
    ): Promise<LaunchShowcaseOrganizationEntitlementsRow> {
        await this.ensureOrganizationEntitlements(organizationId);
        const { data, error } = await this.supabase
            .from(ENTITLEMENTS)
            .update({
                default_import_product_profile_id: productProfileId,
                updated_at: new Date().toISOString(),
            })
            .eq("organization_id", organizationId)
            .select(
                "organization_id, bundled_launch_sku, bundled_launch_grant_consumed, credit_balance, extra_slot_expires_at, default_import_product_profile_id"
            )
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to update default import profile", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTITLEMENTS },
            });
        }
        return data as LaunchShowcaseOrganizationEntitlementsRow;
    }

    async listApprovedEntriesForOrganizations(organizationIds: string[]): Promise<LaunchShowcaseEntryRow[]> {
        if (organizationIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("status", "approved")
            .in("organization_id", organizationIds)
            .order("approved_at", { ascending: false });
        if (error) {
            throw new DatabaseError("Failed to list approved entries", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data ?? []) as LaunchShowcaseEntryRow[];
    }

    async getLatestViewCountForShowcasePost(showcasePostId: string): Promise<number> {
        const { data, error } = await this.supabase
            .from(SNAPSHOTS)
            .select("view_count")
            .eq("showcase_post_id", showcasePostId)
            .order("snapshot_date", { ascending: false })
            .limit(1)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load post metrics", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: SNAPSHOTS },
            });
        }
        return typeof data?.view_count === "number" ? data.view_count : 0;
    }

    async listNotesByAuthorOnApprovedPosts(
        authorUserId: string,
        limit: number
    ): Promise<LaunchShowcaseNoteDetailRow[]> {
        const { data, error } = await this.supabase
            .from(NOTES)
            .select(
                `id, post_group_id, body, prompt_key, question_text, author_user_id, author_product_profile_id, created_at,
                launch_showcase_post_groups!inner(
                    launch_showcase_entries!inner(status)
                )`
            )
            .eq("author_user_id", authorUserId)
            .order("created_at", { ascending: false })
            .limit(Math.min(limit, 100));
        if (error) {
            throw new DatabaseError("Failed to list author notes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: NOTES },
            });
        }
        const rows: LaunchShowcaseNoteDetailRow[] = [];
        for (const raw of data ?? []) {
            const groupJoin = raw.launch_showcase_post_groups as
                | { launch_showcase_entries: { status: string } | { status: string }[] }
                | { launch_showcase_entries: { status: string } | { status: string }[] }[];
            const group = Array.isArray(groupJoin) ? groupJoin[0] : groupJoin;
            const entryJoin = group?.launch_showcase_entries;
            const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
            if (entry?.status !== "approved") continue;
            rows.push({
                id: raw.id as string,
                post_group_id: raw.post_group_id as string,
                body: raw.body as string,
                prompt_key: (raw.prompt_key as string) ?? "why_working",
                question_text: (raw.question_text as string) ?? "Why is this working?",
                author_user_id: raw.author_user_id as string,
                author_product_profile_id: (raw.author_product_profile_id as string | null) ?? null,
                created_at: raw.created_at as string,
            });
        }
        return rows;
    }

    async listLaunchShowcaseClaims(): Promise<LaunchShowcaseClaimRow[]> {
        const { data, error } = await this.supabase
            .from(CLAIMS)
            .select(
                "id, token_hash, product_profile_id, prefill, claimed_by_user_id, claimed_at, expires_at, created_at"
            )
            .order("created_at", { ascending: false })
            .limit(500);
        if (error) {
            throw new DatabaseError("Failed to list launch showcase claims", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: CLAIMS },
            });
        }
        return (data ?? []) as LaunchShowcaseClaimRow[];
    }

    async findLaunchShowcaseClaimById(claimId: string): Promise<LaunchShowcaseClaimRow | null> {
        const { data, error } = await this.supabase
            .from(CLAIMS)
            .select(
                "id, token_hash, product_profile_id, prefill, claimed_by_user_id, claimed_at, expires_at, created_at"
            )
            .eq("id", claimId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load launch showcase claim", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: CLAIMS },
            });
        }
        return (data as LaunchShowcaseClaimRow | null) ?? null;
    }

    async insertLaunchShowcaseClaim(params: {
        tokenHash: string;
        prefill: LaunchShowcaseClaimPrefill;
        productProfileId: string | null;
        expiresAt: string | null;
    }): Promise<LaunchShowcaseClaimRow> {
        const { data, error } = await this.supabase
            .from(CLAIMS)
            .insert({
                token_hash: params.tokenHash,
                prefill: params.prefill,
                product_profile_id: params.productProfileId,
                expires_at: params.expiresAt,
            })
            .select(
                "id, token_hash, product_profile_id, prefill, claimed_by_user_id, claimed_at, expires_at, created_at"
            )
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to create launch showcase claim", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: CLAIMS },
            });
        }
        return data as LaunchShowcaseClaimRow;
    }

    async updateLaunchShowcaseClaimPrefill(
        claimId: string,
        prefill: LaunchShowcaseClaimPrefill
    ): Promise<LaunchShowcaseClaimRow> {
        const { data, error } = await this.supabase
            .from(CLAIMS)
            .update({ prefill })
            .eq("id", claimId)
            .select(
                "id, token_hash, product_profile_id, prefill, claimed_by_user_id, claimed_at, expires_at, created_at"
            )
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to update launch showcase claim", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: CLAIMS },
            });
        }
        return data as LaunchShowcaseClaimRow;
    }

    async getEntryPreviewShareSettings(entryId: string): Promise<LaunchShowcaseEntryPreviewShareSettings | null> {
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(PREVIEW_SHARE_COLS)
            .eq("id", entryId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load entry preview share settings", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data as LaunchShowcaseEntryPreviewShareSettings | null) ?? null;
    }

    async findEntryByPreviewShareTokenHashes(tokenHashes: string[]): Promise<LaunchShowcaseEntryRow | null> {
        const unique = [...new Set(tokenHashes.filter(Boolean))];
        if (unique.length === 0) return null;
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .select(ENTRY_COLS)
            .eq("preview_share_enabled", true)
            .in("preview_share_token_hash", unique)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load showcase entry by preview share token", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return (data as LaunchShowcaseEntryRow | null) ?? null;
    }

    async setEntryPreviewShareToken(
        entryId: string,
        tokenHash: string
    ): Promise<LaunchShowcaseEntryPreviewShareSettings> {
        const now = new Date().toISOString();
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .update({
                preview_share_enabled: true,
                preview_share_token_hash: tokenHash,
                preview_share_rotated_at: now,
                updated_at: now,
            })
            .eq("id", entryId)
            .select(PREVIEW_SHARE_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to enable entry preview share link", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return data as LaunchShowcaseEntryPreviewShareSettings;
    }

    async disableEntryPreviewShare(entryId: string): Promise<LaunchShowcaseEntryPreviewShareSettings> {
        const now = new Date().toISOString();
        const { data, error } = await this.supabase
            .from(ENTRIES)
            .update({
                preview_share_enabled: false,
                preview_share_token_hash: null,
                preview_share_rotated_at: null,
                updated_at: now,
            })
            .eq("id", entryId)
            .select(PREVIEW_SHARE_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to disable entry preview share link", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: ENTRIES },
            });
        }
        return data as LaunchShowcaseEntryPreviewShareSettings;
    }

    async listVisibleProductReviewsForEntry(entryId: string): Promise<LaunchShowcaseProductReviewRow[]> {
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEWS)
            .select(
                "id, entry_id, author_user_id, rating, body, is_hidden, report_count, created_at, updated_at"
            )
            .eq("entry_id", entryId)
            .eq("is_hidden", false)
            .order("created_at", { ascending: false });
        if (error) {
            throw new DatabaseError("Failed to list product reviews", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_REVIEWS },
            });
        }
        return (data as LaunchShowcaseProductReviewRow[]) ?? [];
    }

    async listProductReviewRepliesForReviewIds(
        reviewIds: string[]
    ): Promise<LaunchShowcaseProductReviewReplyRow[]> {
        if (reviewIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEW_REPLIES)
            .select("id, review_id, author_user_id, body, created_at, updated_at")
            .in("review_id", reviewIds);
        if (error) {
            throw new DatabaseError("Failed to list product review replies", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_REVIEW_REPLIES },
            });
        }
        return (data as LaunchShowcaseProductReviewReplyRow[]) ?? [];
    }

    async listPublicUserBriefs(userIds: string[]): Promise<LaunchShowcasePublicUserBriefRow[]> {
        if (userIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(USERS_TABLE)
            .select("id, username, full_name, user_profiles(avatar_url)")
            .in("id", userIds);
        if (error) {
            throw new DatabaseError("Failed to load public user profiles", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: USERS_TABLE },
            });
        }
        return (data ?? []).map((row) => {
            const rawProfile = row.user_profiles as { avatar_url: string | null } | { avatar_url: string | null }[] | null;
            const profile = Array.isArray(rawProfile) ? rawProfile[0] : rawProfile;
            return {
                id: row.id as string,
                username: (row.username as string | null) ?? null,
                full_name: (row.full_name as string | null) ?? null,
                avatar_url: profile?.avatar_url ?? null,
            } satisfies LaunchShowcasePublicUserBriefRow;
        });
    }

    async findProductReviewForAuthor(
        entryId: string,
        authorUserId: string
    ): Promise<LaunchShowcaseProductReviewRow | null> {
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEWS)
            .select(
                "id, entry_id, author_user_id, rating, body, is_hidden, report_count, created_at, updated_at"
            )
            .eq("entry_id", entryId)
            .eq("author_user_id", authorUserId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load product review", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_REVIEWS },
            });
        }
        return (data as LaunchShowcaseProductReviewRow | null) ?? null;
    }

    async upsertProductReview(params: {
        entryId: string;
        authorUserId: string;
        rating: number;
        body: string | null;
    }): Promise<LaunchShowcaseProductReviewRow> {
        const now = new Date().toISOString();
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEWS)
            .upsert(
                {
                    entry_id: params.entryId,
                    author_user_id: params.authorUserId,
                    rating: params.rating,
                    body: params.body,
                    updated_at: now,
                },
                { onConflict: "entry_id,author_user_id" }
            )
            .select(
                "id, entry_id, author_user_id, rating, body, is_hidden, report_count, created_at, updated_at"
            )
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to save product review", {
                cause: error as unknown as Error,
                operation: "upsert",
                resource: { type: "table", name: PRODUCT_REVIEWS },
            });
        }
        return data as LaunchShowcaseProductReviewRow;
    }

    async upsertProductReviewReply(params: {
        reviewId: string;
        authorUserId: string;
        body: string;
    }): Promise<LaunchShowcaseProductReviewReplyRow> {
        const now = new Date().toISOString();
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEW_REPLIES)
            .upsert(
                {
                    review_id: params.reviewId,
                    author_user_id: params.authorUserId,
                    body: params.body,
                    updated_at: now,
                },
                { onConflict: "review_id" }
            )
            .select("id, review_id, author_user_id, body, created_at, updated_at")
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to save product review reply", {
                cause: error as unknown as Error,
                operation: "upsert",
                resource: { type: "table", name: PRODUCT_REVIEW_REPLIES },
            });
        }
        return data as LaunchShowcaseProductReviewReplyRow;
    }

    async getProductReviewEntryContext(reviewId: string): Promise<{
        organizationId: string;
        entryStatus: string;
        authorUserId: string;
        reviewHidden: boolean;
    } | null> {
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEWS)
            .select(
                "author_user_id, is_hidden, launch_showcase_entries!inner(organization_id, status)"
            )
            .eq("id", reviewId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load product review context", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_REVIEWS },
            });
        }
        if (!data) return null;
        const entryJoin = data.launch_showcase_entries as
            | { organization_id: string; status: string }
            | { organization_id: string; status: string }[];
        const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
        if (!entry) return null;
        return {
            organizationId: entry.organization_id,
            entryStatus: entry.status,
            authorUserId: data.author_user_id as string,
            reviewHidden: Boolean(data.is_hidden),
        };
    }

    async insertProductReviewReport(params: {
        reviewId: string;
        reporterUserId: string;
        reason: string | null;
    }): Promise<boolean> {
        const { error } = await this.supabase.from(PRODUCT_REVIEW_REPORTS).insert({
            review_id: params.reviewId,
            reporter_user_id: params.reporterUserId,
            reason: params.reason,
        });
        if (error) {
            if (error.code === "23505") return false;
            throw new DatabaseError("Failed to report product review", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: PRODUCT_REVIEW_REPORTS },
            });
        }
        return true;
    }

    async listProductReviewReportedIdsForUser(
        userId: string,
        reviewIds: string[]
    ): Promise<Set<string>> {
        const out = new Set<string>();
        if (reviewIds.length === 0) return out;
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEW_REPORTS)
            .select("review_id")
            .eq("reporter_user_id", userId)
            .in("review_id", reviewIds);
        if (error) {
            throw new DatabaseError("Failed to load product review reports", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_REVIEW_REPORTS },
            });
        }
        for (const row of data ?? []) {
            out.add(row.review_id as string);
        }
        return out;
    }

    async incrementProductReviewReportCount(reviewId: string): Promise<number> {
        const { data, error } = await this.supabase
            .from(PRODUCT_REVIEWS)
            .select("report_count")
            .eq("id", reviewId)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to load product review report count", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_REVIEWS },
            });
        }
        const next = (data.report_count as number) + 1;
        const { error: updateError } = await this.supabase
            .from(PRODUCT_REVIEWS)
            .update({ report_count: next, updated_at: new Date().toISOString() })
            .eq("id", reviewId);
        if (updateError) {
            throw new DatabaseError("Failed to update product review report count", {
                cause: updateError as unknown as Error,
                operation: "update",
                resource: { type: "table", name: PRODUCT_REVIEWS },
            });
        }
        return next;
    }

    async hideProductReview(reviewId: string): Promise<void> {
        const { error } = await this.supabase
            .from(PRODUCT_REVIEWS)
            .update({ is_hidden: true, updated_at: new Date().toISOString() })
            .eq("id", reviewId);
        if (error) {
            throw new DatabaseError("Failed to hide product review", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: PRODUCT_REVIEWS },
            });
        }
    }

    async countVisibleProductUpdatesForEntry(entryId: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(PRODUCT_UPDATES)
            .select("id", { count: "exact", head: true })
            .eq("entry_id", entryId)
            .is("deleted_at", null);
        if (error) {
            throw new DatabaseError("Failed to count product updates", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATES },
            });
        }
        return count ?? 0;
    }

    async listVisibleProductUpdatesForEntry(
        entryId: string,
        limit: number,
        offset: number
    ): Promise<LaunchShowcaseProductUpdateRow[]> {
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATES)
            .select(PRODUCT_UPDATE_COLS)
            .eq("entry_id", entryId)
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .range(offset, offset + limit - 1);
        if (error) {
            throw new DatabaseError("Failed to list product updates", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATES },
            });
        }
        return (data as LaunchShowcaseProductUpdateRow[]) ?? [];
    }

    async findVisibleProductUpdateById(updateId: string): Promise<LaunchShowcaseProductUpdateRow | null> {
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATES)
            .select(PRODUCT_UPDATE_COLS)
            .eq("id", updateId)
            .is("deleted_at", null)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load product update", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATES },
            });
        }
        return (data as LaunchShowcaseProductUpdateRow | null) ?? null;
    }

    async getProductUpdateEntryContext(updateId: string): Promise<{
        entryId: string;
        organizationId: string;
        entryStatus: string;
        entrySlug: string;
        authorUserId: string;
        deleted: boolean;
    } | null> {
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATES)
            .select(
                "author_user_id, deleted_at, launch_showcase_entries!inner(id, organization_id, status, slug)"
            )
            .eq("id", updateId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load product update context", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATES },
            });
        }
        if (!data) return null;
        const entryJoin = data.launch_showcase_entries as
            | { id: string; organization_id: string; status: string; slug: string }
            | { id: string; organization_id: string; status: string; slug: string }[];
        const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
        if (!entry) return null;
        return {
            entryId: entry.id,
            organizationId: entry.organization_id,
            entryStatus: entry.status,
            entrySlug: entry.slug,
            authorUserId: data.author_user_id as string,
            deleted: data.deleted_at != null,
        };
    }

    async insertProductUpdate(params: {
        entryId: string;
        authorUserId: string;
        title: string | null;
        body: string;
        metricsSnapshot: LaunchShowcaseProductUpdateMetricsSnapshot | null;
    }): Promise<LaunchShowcaseProductUpdateRow> {
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATES)
            .insert({
                entry_id: params.entryId,
                author_user_id: params.authorUserId,
                title: params.title,
                body: params.body,
                metrics_snapshot: params.metricsSnapshot,
            })
            .select(PRODUCT_UPDATE_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to create product update", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: PRODUCT_UPDATES },
            });
        }
        return data as LaunchShowcaseProductUpdateRow;
    }

    async updateProductUpdate(
        updateId: string,
        patch: { title?: string | null; body?: string }
    ): Promise<LaunchShowcaseProductUpdateRow> {
        const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (patch.title !== undefined) row.title = patch.title;
        if (patch.body !== undefined) row.body = patch.body;
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATES)
            .update(row)
            .eq("id", updateId)
            .is("deleted_at", null)
            .select(PRODUCT_UPDATE_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to update product update", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: PRODUCT_UPDATES },
            });
        }
        return data as LaunchShowcaseProductUpdateRow;
    }

    async softDeleteProductUpdate(updateId: string): Promise<void> {
        const now = new Date().toISOString();
        const { error } = await this.supabase
            .from(PRODUCT_UPDATES)
            .update({ deleted_at: now, updated_at: now })
            .eq("id", updateId)
            .is("deleted_at", null);
        if (error) {
            throw new DatabaseError("Failed to delete product update", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: PRODUCT_UPDATES },
            });
        }
    }

    async countFollowersForEntry(entryId: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(FOLLOWS)
            .select("id", { count: "exact", head: true })
            .eq("entry_id", entryId);
        if (error) {
            throw new DatabaseError("Failed to count showcase followers", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: FOLLOWS },
            });
        }
        return count ?? 0;
    }

    async listFollowerUserIdsForEntry(entryId: string): Promise<string[]> {
        const { data, error } = await this.supabase.from(FOLLOWS).select("user_id").eq("entry_id", entryId);
        if (error) {
            throw new DatabaseError("Failed to list showcase followers", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: FOLLOWS },
            });
        }
        return (data ?? []).map((row) => row.user_id as string);
    }

    async insertProductUpdateLike(updateId: string, userId: string): Promise<void> {
        const { error } = await this.supabase.from(PRODUCT_UPDATE_LIKES).upsert(
            { update_id: updateId, user_id: userId },
            { onConflict: "update_id,user_id", ignoreDuplicates: true }
        );
        if (error) {
            throw new DatabaseError("Failed to like product update", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: PRODUCT_UPDATE_LIKES },
            });
        }
    }

    async deleteProductUpdateLike(updateId: string, userId: string): Promise<void> {
        const { error } = await this.supabase
            .from(PRODUCT_UPDATE_LIKES)
            .delete()
            .eq("update_id", updateId)
            .eq("user_id", userId);
        if (error) {
            throw new DatabaseError("Failed to unlike product update", {
                cause: error as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: PRODUCT_UPDATE_LIKES },
            });
        }
    }

    async countProductUpdateLikes(updateId: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(PRODUCT_UPDATE_LIKES)
            .select("id", { count: "exact", head: true })
            .eq("update_id", updateId);
        if (error) {
            throw new DatabaseError("Failed to count product update likes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_LIKES },
            });
        }
        return count ?? 0;
    }

    async listProductUpdateLikeCounts(updateIds: string[]): Promise<Map<string, number>> {
        const out = new Map<string, number>();
        if (updateIds.length === 0) return out;
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATE_LIKES)
            .select("update_id")
            .in("update_id", updateIds);
        if (error) {
            throw new DatabaseError("Failed to list product update likes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_LIKES },
            });
        }
        for (const id of updateIds) out.set(id, 0);
        for (const row of data ?? []) {
            const updateId = row.update_id as string;
            out.set(updateId, (out.get(updateId) ?? 0) + 1);
        }
        return out;
    }

    async listProductUpdateLikedIdsForUser(userId: string, updateIds: string[]): Promise<Set<string>> {
        const out = new Set<string>();
        if (updateIds.length === 0) return out;
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATE_LIKES)
            .select("update_id")
            .eq("user_id", userId)
            .in("update_id", updateIds);
        if (error) {
            throw new DatabaseError("Failed to load product update likes for user", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_LIKES },
            });
        }
        for (const row of data ?? []) {
            out.add(row.update_id as string);
        }
        return out;
    }

    async listVisibleProductUpdateCommentsForUpdateIds(
        updateIds: string[]
    ): Promise<LaunchShowcaseProductUpdateCommentRow[]> {
        if (updateIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENTS)
            .select(PRODUCT_UPDATE_COMMENT_COLS)
            .in("update_id", updateIds)
            .is("deleted_at", null)
            .order("created_at", { ascending: true });
        if (error) {
            throw new DatabaseError("Failed to list product update comments", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENTS },
            });
        }
        return (data as LaunchShowcaseProductUpdateCommentRow[]) ?? [];
    }

    async insertProductUpdateComment(params: {
        updateId: string;
        authorUserId: string;
        parentCommentId: string | null;
        body: string;
    }): Promise<LaunchShowcaseProductUpdateCommentRow> {
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENTS)
            .insert({
                update_id: params.updateId,
                author_user_id: params.authorUserId,
                parent_comment_id: params.parentCommentId,
                body: params.body,
            })
            .select(PRODUCT_UPDATE_COMMENT_COLS)
            .single();
        if (error || !data) {
            throw new DatabaseError("Failed to create product update comment", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENTS },
            });
        }
        return data as LaunchShowcaseProductUpdateCommentRow;
    }

    async getProductUpdateCommentContext(commentId: string): Promise<{
        updateId: string;
        entryId: string;
        organizationId: string;
        entryStatus: string;
        authorUserId: string;
        parentCommentId: string | null;
        deleted: boolean;
    } | null> {
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENTS)
            .select(
                "update_id, author_user_id, parent_comment_id, deleted_at, launch_showcase_product_updates!inner(id, deleted_at, launch_showcase_entries!inner(id, organization_id, status))"
            )
            .eq("id", commentId)
            .maybeSingle();
        if (error) {
            throw new DatabaseError("Failed to load product update comment context", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENTS },
            });
        }
        if (!data) return null;
        const updateJoin = data.launch_showcase_product_updates as
            | {
                  id: string;
                  deleted_at: string | null;
                  launch_showcase_entries:
                      | { id: string; organization_id: string; status: string }
                      | { id: string; organization_id: string; status: string }[];
              }
            | {
                  id: string;
                  deleted_at: string | null;
                  launch_showcase_entries:
                      | { id: string; organization_id: string; status: string }
                      | { id: string; organization_id: string; status: string }[];
              }[];
        const updateRow = Array.isArray(updateJoin) ? updateJoin[0] : updateJoin;
        if (!updateRow) return null;
        const entryJoin = updateRow.launch_showcase_entries;
        const entry = Array.isArray(entryJoin) ? entryJoin[0] : entryJoin;
        if (!entry) return null;
        return {
            updateId: updateRow.id,
            entryId: entry.id,
            organizationId: entry.organization_id,
            entryStatus: entry.status,
            authorUserId: data.author_user_id as string,
            parentCommentId: (data.parent_comment_id as string | null) ?? null,
            deleted: data.deleted_at != null || updateRow.deleted_at != null,
        };
    }

    async softDeleteProductUpdateComment(commentId: string): Promise<void> {
        const now = new Date().toISOString();
        const { error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENTS)
            .update({ deleted_at: now, updated_at: now })
            .eq("id", commentId)
            .is("deleted_at", null);
        if (error) {
            throw new DatabaseError("Failed to delete product update comment", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENTS },
            });
        }
    }

    async insertProductUpdateCommentLike(commentId: string, userId: string): Promise<void> {
        const { error } = await this.supabase.from(PRODUCT_UPDATE_COMMENT_LIKES).upsert(
            { comment_id: commentId, user_id: userId },
            { onConflict: "comment_id,user_id", ignoreDuplicates: true }
        );
        if (error) {
            throw new DatabaseError("Failed to like product update comment", {
                cause: error as unknown as Error,
                operation: "insert",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENT_LIKES },
            });
        }
    }

    async deleteProductUpdateCommentLike(commentId: string, userId: string): Promise<void> {
        const { error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENT_LIKES)
            .delete()
            .eq("comment_id", commentId)
            .eq("user_id", userId);
        if (error) {
            throw new DatabaseError("Failed to unlike product update comment", {
                cause: error as unknown as Error,
                operation: "delete",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENT_LIKES },
            });
        }
    }

    async countProductUpdateCommentLikes(commentId: string): Promise<number> {
        const { count, error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENT_LIKES)
            .select("id", { count: "exact", head: true })
            .eq("comment_id", commentId);
        if (error) {
            throw new DatabaseError("Failed to count product update comment likes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENT_LIKES },
            });
        }
        return count ?? 0;
    }

    async listProductUpdateCommentLikeCounts(commentIds: string[]): Promise<Map<string, number>> {
        const out = new Map<string, number>();
        if (commentIds.length === 0) return out;
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENT_LIKES)
            .select("comment_id")
            .in("comment_id", commentIds);
        if (error) {
            throw new DatabaseError("Failed to list product update comment likes", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENT_LIKES },
            });
        }
        for (const id of commentIds) out.set(id, 0);
        for (const row of data ?? []) {
            const commentId = row.comment_id as string;
            out.set(commentId, (out.get(commentId) ?? 0) + 1);
        }
        return out;
    }

    async listProductUpdateCommentLikedIdsForUser(userId: string, commentIds: string[]): Promise<Set<string>> {
        const out = new Set<string>();
        if (commentIds.length === 0) return out;
        const { data, error } = await this.supabase
            .from(PRODUCT_UPDATE_COMMENT_LIKES)
            .select("comment_id")
            .eq("user_id", userId)
            .in("comment_id", commentIds);
        if (error) {
            throw new DatabaseError("Failed to load product update comment likes for user", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: PRODUCT_UPDATE_COMMENT_LIKES },
            });
        }
        for (const row of data ?? []) {
            out.add(row.comment_id as string);
        }
        return out;
    }
}