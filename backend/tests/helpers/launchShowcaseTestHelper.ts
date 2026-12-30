import type { SupabaseClient } from "@supabase/supabase-js";
import { faker } from "@faker-js/faker";
import { v4 as uuidv4 } from "uuid";

import { insertTestSocialIntegration } from "./integrationTestHelper";

export type LaunchShowcaseApprovedFixture = {
    entryId: string;
    postGroupId: string;
    productProfileId: string;
    integrationId: string;
    slug: string;
};

export type LaunchShowcaseDraftEntryFixture = {
    entryId: string;
    productProfileId: string;
    slug: string;
};

/**
 * Service-role fixtures for launch-showcase integration tests (approved chart rows, drafts, notes).
 * Tracks rows for {@link cleanup}; does not delete workspaces or auth users.
 */
export class LaunchShowcaseTestHelper {
    private readonly entryIds: string[] = [];
    private readonly productProfileIds: string[] = [];
    private readonly integrationIds: string[] = [];
    private readonly noteIds: string[] = [];

    constructor(private readonly adminSupabase: SupabaseClient) {}

    async createProductProfile(params: {
        organizationId: string;
        createdByUserId: string;
        name?: string;
    }): Promise<string> {
        const id = uuidv4();
        const { error } = await this.adminSupabase.from("auto_launch_product_profiles").insert({
            id,
            organization_id: params.organizationId,
            name: params.name ?? `Showcase test ${faker.string.alphanumeric(6)}`,
            profile_data: {},
            created_by_user_id: params.createdByUserId,
        });
        if (error) {
            throw new Error(`createProductProfile failed: ${error.message}`);
        }
        this.productProfileIds.push(id);
        return id;
    }

    async createApprovedChartFixture(params: {
        organizationId: string;
        createdByUserId: string;
        slug?: string;
        caption?: string;
        platform?: string;
        providerIdentifier?: string;
    }): Promise<LaunchShowcaseApprovedFixture> {
        const slug =
            params.slug ??
            `ls-${faker.string.alphanumeric(10).toLowerCase()}`.replace(/[^a-z0-9-]/g, "a");
        const { integrationId } = await insertTestSocialIntegration(
            this.adminSupabase,
            params.organizationId,
            {
                providerIdentifier: params.providerIdentifier ?? "threads",
            }
        );
        this.integrationIds.push(integrationId);

        const productProfileId = await this.createProductProfile({
            organizationId: params.organizationId,
            createdByUserId: params.createdByUserId,
        });

        const entryId = uuidv4();
        const now = new Date().toISOString();
        const { error: entryError } = await this.adminSupabase.from("launch_showcase_entries").insert({
            id: entryId,
            organization_id: params.organizationId,
            product_profile_id: productProfileId,
            slug,
            status: "approved",
            launch_sku: "free",
            approved_at: now,
            created_by_user_id: params.createdByUserId,
        });
        if (entryError) {
            throw new Error(`createApprovedChartFixture entry failed: ${entryError.message}`);
        }
        this.entryIds.push(entryId);

        const postGroupId = uuidv4();
        const { error: groupError } = await this.adminSupabase.from("launch_showcase_post_groups").insert({
            id: postGroupId,
            entry_id: entryId,
            on_chart: true,
            published_at: now,
        });
        if (groupError) {
            throw new Error(`createApprovedChartFixture post group failed: ${groupError.message}`);
        }

        const { error: postError } = await this.adminSupabase.from("launch_showcase_posts").insert({
            id: uuidv4(),
            post_group_id: postGroupId,
            integration_id: integrationId,
            external_id: `ext-${faker.string.alphanumeric(16)}`,
            source: "native",
            media_kind: "text",
            platform: params.platform ?? "threads",
            caption: params.caption ?? "Integration test chart post caption",
            post_url: `https://example.com/posts/${faker.string.alphanumeric(12)}`,
            published_at: now,
        });
        if (postError) {
            throw new Error(`createApprovedChartFixture post failed: ${postError.message}`);
        }

        return { entryId, postGroupId, productProfileId, integrationId, slug };
    }

    async createDraftEntry(params: {
        organizationId: string;
        createdByUserId: string;
        slug?: string;
    }): Promise<LaunchShowcaseDraftEntryFixture> {
        const slug =
            params.slug ??
            `ls-draft-${faker.string.alphanumeric(10).toLowerCase()}`.replace(/[^a-z0-9-]/g, "a");
        const productProfileId = await this.createProductProfile({
            organizationId: params.organizationId,
            createdByUserId: params.createdByUserId,
        });

        const entryId = uuidv4();
        const { error } = await this.adminSupabase.from("launch_showcase_entries").insert({
            id: entryId,
            organization_id: params.organizationId,
            product_profile_id: productProfileId,
            slug,
            status: "draft",
            launch_sku: "free",
            created_by_user_id: params.createdByUserId,
        });
        if (error) {
            throw new Error(`createDraftEntry failed: ${error.message}`);
        }
        this.entryIds.push(entryId);
        return { entryId, productProfileId, slug };
    }

    async createDraftChartFixture(params: {
        organizationId: string;
        createdByUserId: string;
        slug?: string;
    }): Promise<{ entryId: string; postGroupId: string; productProfileId: string; slug: string }> {
        const draft = await this.createDraftEntry(params);
        const postGroupId = uuidv4();
        const now = new Date().toISOString();
        const { error: groupError } = await this.adminSupabase.from("launch_showcase_post_groups").insert({
            id: postGroupId,
            entry_id: draft.entryId,
            on_chart: true,
            published_at: now,
        });
        if (groupError) {
            throw new Error(`createDraftChartFixture post group failed: ${groupError.message}`);
        }
        return {
            entryId: draft.entryId,
            postGroupId,
            productProfileId: draft.productProfileId,
            slug: draft.slug,
        };
    }

    async setEntryLaunchSku(entryId: string, launchSku: "free" | "standard" | "premium"): Promise<void> {
        const { error } = await this.adminSupabase
            .from("launch_showcase_entries")
            .update({ launch_sku: launchSku })
            .eq("id", entryId);
        if (error) {
            throw new Error(`setEntryLaunchSku failed: ${error.message}`);
        }
    }

    async insertNote(params: {
        postGroupId: string;
        authorUserId: string;
        body: string;
        createdAt?: string;
    }): Promise<string> {
        const id = uuidv4();
        const row: Record<string, unknown> = {
            id,
            post_group_id: params.postGroupId,
            author_user_id: params.authorUserId,
            prompt_key: "why_working",
            question_text: "Why is this working?",
            body: params.body,
        };
        if (params.createdAt) {
            row.created_at = params.createdAt;
            row.updated_at = params.createdAt;
        }
        const { error } = await this.adminSupabase.from("launch_showcase_notes").insert(row);
        if (error) {
            throw new Error(`insertNote failed: ${error.message}`);
        }
        this.noteIds.push(id);
        return id;
    }

    async setSubmitGateWaived(entryId: string, waived: boolean): Promise<void> {
        const { error } = await this.adminSupabase
            .from("launch_showcase_entries")
            .update({ submit_gate_waived: waived, updated_at: new Date().toISOString() })
            .eq("id", entryId);
        if (error) {
            throw new Error(`setSubmitGateWaived failed: ${error.message}`);
        }
    }

    /**
     * Additional on-chart post group for an approved listing (e.g. owner imports a second Facebook post).
     */
    async addOnChartPostGroupToEntry(params: {
        entryId: string;
        integrationId: string;
        platform?: string;
        caption?: string;
        publishedAt?: string;
        postUrl?: string;
    }): Promise<string> {
        const postGroupId = uuidv4();
        const publishedAt = params.publishedAt ?? new Date().toISOString();
        const { error: groupError } = await this.adminSupabase.from("launch_showcase_post_groups").insert({
            id: postGroupId,
            entry_id: params.entryId,
            on_chart: true,
            published_at: publishedAt,
        });
        if (groupError) {
            throw new Error(`addOnChartPostGroupToEntry post group failed: ${groupError.message}`);
        }

        const { error: postError } = await this.adminSupabase.from("launch_showcase_posts").insert({
            id: uuidv4(),
            post_group_id: postGroupId,
            integration_id: params.integrationId,
            external_id: `ext-${faker.string.alphanumeric(16)}`,
            source: "native",
            media_kind: "text",
            platform: params.platform ?? "facebook",
            caption: params.caption ?? "Second chart post caption for integration tests",
            post_url:
                params.postUrl ??
                `https://www.facebook.com/permalink.php?story_fbid=pfbid${faker.string.alphanumeric(8)}&id=61591368794883`,
            published_at: publishedAt,
        });
        if (postError) {
            throw new Error(`addOnChartPostGroupToEntry post failed: ${postError.message}`);
        }
        return postGroupId;
    }

    /** Post group on a non-approved entry (draft listing) — notes must not be accepted. */
    async createDraftListingPostGroup(entryId: string): Promise<string> {
        const postGroupId = uuidv4();
        const now = new Date().toISOString();
        const { error } = await this.adminSupabase.from("launch_showcase_post_groups").insert({
            id: postGroupId,
            entry_id: entryId,
            on_chart: false,
            published_at: now,
        });
        if (error) {
            throw new Error(`createDraftListingPostGroup failed: ${error.message}`);
        }
        return postGroupId;
    }

    async setBundledLaunchGrant(params: {
        organizationId: string;
        bundledLaunchSku: "standard" | "premium" | null;
        bundledLaunchGrantConsumed?: boolean;
    }): Promise<void> {
        const { error } = await this.adminSupabase.from("launch_showcase_organization_entitlements").upsert(
            {
                organization_id: params.organizationId,
                bundled_launch_sku: params.bundledLaunchSku,
                bundled_launch_grant_consumed: params.bundledLaunchGrantConsumed ?? false,
                credit_balance: 0,
                updated_at: new Date().toISOString(),
            },
            { onConflict: "organization_id" }
        );
        if (error) {
            throw new Error(`setBundledLaunchGrant failed: ${error.message}`);
        }
    }

    async getEntryStatus(entryId: string): Promise<string | null> {
        const { data, error } = await this.adminSupabase
            .from("launch_showcase_entries")
            .select("status")
            .eq("id", entryId)
            .maybeSingle();
        if (error) {
            throw new Error(`getEntryStatus failed: ${error.message}`);
        }
        return (data?.status as string | undefined) ?? null;
    }

    async cleanup(): Promise<void> {
        if (this.noteIds.length) {
            try {
                await this.adminSupabase.from("launch_showcase_notes").delete().in("id", this.noteIds);
            } catch {
                // ignore
            }
        }
        for (const entryId of [...this.entryIds].reverse()) {
            try {
                await this.adminSupabase.from("launch_showcase_entries").delete().eq("id", entryId);
            } catch {
                // ignore
            }
        }
        if (this.productProfileIds.length) {
            try {
                await this.adminSupabase
                    .from("auto_launch_product_profiles")
                    .delete()
                    .in("id", this.productProfileIds);
            } catch {
                // ignore
            }
        }
        if (this.integrationIds.length) {
            try {
                await this.adminSupabase.from("integrations").delete().in("id", this.integrationIds);
            } catch {
                // ignore
            }
        }
        this.noteIds.length = 0;
        this.entryIds.length = 0;
        this.productProfileIds.length = 0;
        this.integrationIds.length = 0;
    }
}

/** Long enough to satisfy the submit-gate community note minimum (20 characters). */
export const LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY =
    "This is a helpful community note for launch submit gate integration tests.";