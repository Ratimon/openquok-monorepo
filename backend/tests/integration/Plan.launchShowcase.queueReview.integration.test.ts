import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import supertest from "supertest";

import { app } from "../../app";
import { config } from "../../config/GlobalConfig";
import {
    LaunchShowcaseIntegrationHarness,
    launchShowcaseIntegrationPaths,
} from "../helpers/launchShowcaseIntegrationHarness";

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase = supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.setTimeout(90_000);

describeIfSupabase("Launch showcase queue and admin review (integration)", () => {
    const adminSupabase = createClient(supabaseUrl!, supabaseSecretKey!) as SupabaseClient;
    const harness = new LaunchShowcaseIntegrationHarness(adminSupabase);

    let submitGateSchemaReady = false;

    beforeAll(() => {
        harness.installAuthMocks();
    });

    beforeAll(async () => {
        const { error } = await adminSupabase
            .from("launch_showcase_entries")
            .select("review_queued_at")
            .limit(1);
        submitGateSchemaReady = !error;
    });

    function requireSubmitGateSchema(): void {
        if (!submitGateSchemaReady) {
            throw new Error(
                "launch_showcase_entries.review_queued_at is missing. Apply local Supabase migrations."
            );
        }
    }

    beforeEach(() => {
        requireSubmitGateSchema();
    });

    afterAll(() => {
        harness.restoreAuthMocks();
    });

    afterEach(async () => {
        await harness.cleanup();
    });

    async function platformAdminToken(): Promise<string> {
        const adminUser = await harness.signupUser();
        await harness.promotePlatformAdmin(adminUser.userId);
        return adminUser.accessToken;
    }

    it("queues a waived draft and lets platform admin approve it", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);

        const queueRes = await harness.queueEntry(submitter.accessToken, orgId, draft.entryId);
        expect(queueRes.status).toBe(200);
        expect(queueRes.body.data?.status).toBe("queued");

        const adminToken = await platformAdminToken();
        const reviewRes = await harness.reviewEntry(adminToken, draft.entryId, "approved");
        expect(reviewRes.status).toBe(200);

        const status = await harness.showcaseHelper.getEntryStatus(draft.entryId);
        expect(status).toBe("approved");
    });

    it("rejects an admin review when the listing is not queued", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });

        const adminToken = await platformAdminToken();
        const reviewRes = await harness.reviewEntry(adminToken, draft.entryId, "approved");
        expect(reviewRes.status).toBe(400);
        expect(String(reviewRes.body?.message ?? "")).toMatch(/queued/i);
    });

    it("rejects a listing via admin review and allows re-queue when the gate is waived", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);

        let queueRes = await harness.queueEntry(submitter.accessToken, orgId, draft.entryId);
        expect(queueRes.status).toBe(200);

        const adminToken = await platformAdminToken();
        const rejectRes = await harness.reviewEntry(
            adminToken,
            draft.entryId,
            "rejected",
            "Listing needs clearer product screenshots before we can approve."
        );
        expect(rejectRes.status).toBe(200);
        expect(await harness.showcaseHelper.getEntryStatus(draft.entryId)).toBe("rejected");

        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);
        queueRes = await harness.queueEntry(submitter.accessToken, orgId, draft.entryId);
        expect(queueRes.status).toBe(200);
        expect(queueRes.body.data?.status).toBe("queued");
    });

    it("denies review to a non-platform-admin member", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);
        await harness.queueEntry(submitter.accessToken, orgId, draft.entryId);

        const outsider = await harness.signupUser();
        const reviewRes = await harness.reviewEntry(outsider.accessToken, draft.entryId, "approved");
        expect(reviewRes.status).toBe(403);
    });

    it("surfaces queued listings in the admin queue endpoint", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);
        await harness.queueEntry(submitter.accessToken, orgId, draft.entryId);

        const adminToken = await platformAdminToken();
        const listRes = await supertest(app)
            .get(`${launchShowcaseIntegrationPaths.launchShowcase}/admin/entries`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(listRes.status).toBe(200);
        const rows = listRes.body.data as { id: string }[];
        expect(rows.some((row) => row.id === draft.entryId)).toBe(true);
    });
});