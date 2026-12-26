import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";

import { config } from "../../config/GlobalConfig";
import { LaunchShowcaseIntegrationHarness } from "../helpers/launchShowcaseIntegrationHarness";

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase = supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.setTimeout(90_000);

describeIfSupabase("Launch showcase billing at queue (integration)", () => {
    const adminSupabase = createClient(supabaseUrl!, supabaseSecretKey!) as SupabaseClient;
    const harness = new LaunchShowcaseIntegrationHarness(adminSupabase);

    beforeAll(() => {
        harness.installAuthMocks();
    });

    afterAll(() => {
        harness.restoreAuthMocks();
    });

    afterEach(async () => {
        await harness.cleanup();
    });

    it("consumes a bundled Standard grant when queueing with launchSku standard", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        await harness.showcaseHelper.setBundledLaunchGrant({
            organizationId: orgId,
            bundledLaunchSku: "standard",
            bundledLaunchGrantConsumed: false,
        });

        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);

        let entitlements = await harness.getEntitlements(submitter.accessToken, orgId);
        expect(entitlements.bundledLaunchSku).toBe("standard");
        expect(entitlements.bundledLaunchGrantConsumed).toBe(false);

        const queueRes = await harness.queueEntry(
            submitter.accessToken,
            orgId,
            draft.entryId,
            "standard"
        );
        expect(queueRes.status).toBe(200);
        expect(queueRes.body.data?.launchSku).toBe("standard");
        expect(queueRes.body.data?.status).toBe("queued");

        entitlements = await harness.getEntitlements(submitter.accessToken, orgId);
        expect(entitlements.bundledLaunchGrantConsumed).toBe(true);
    });

    it("returns 402 when queueing Premium without purchase or bundled grant", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        await harness.showcaseHelper.setBundledLaunchGrant({
            organizationId: orgId,
            bundledLaunchSku: null,
            bundledLaunchGrantConsumed: false,
        });

        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);

        const queueRes = await harness.queueEntry(
            submitter.accessToken,
            orgId,
            draft.entryId,
            "premium"
        );
        expect(queueRes.status).toBe(402);
        expect(String(queueRes.body?.message ?? "")).toMatch(/Premium/i);
    });

    it("saves standard target with free entitled tier before checkout", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        const productProfileId = await harness.showcaseHelper.createProductProfile({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });

        const upsertRes = await harness.upsertWorkspaceEntry(submitter.accessToken, orgId, {
            productProfileId,
            slug: `paid-sku-${Date.now()}`,
            launchSku: "standard",
        });
        expect(upsertRes.status).toBe(200);
        expect(upsertRes.body.data?.launchSku).toBe("free");
        expect(upsertRes.body.data?.targetLaunchSku).toBe("standard");
    });

    it("queues Standard when launch SKU was applied via checkout on the entry", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setEntryLaunchSku(draft.entryId, "standard");
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);

        const queueRes = await harness.queueEntry(
            submitter.accessToken,
            orgId,
            draft.entryId,
            "standard"
        );
        expect(queueRes.status).toBe(200);
        expect(queueRes.body.data?.launchSku).toBe("standard");
    });

    it("allows free queue without consuming a bundled grant", async () => {
        const submitter = await harness.signupUser();
        const orgId = await harness.firstOrganizationId(submitter.accessToken);
        await harness.showcaseHelper.setBundledLaunchGrant({
            organizationId: orgId,
            bundledLaunchSku: "standard",
            bundledLaunchGrantConsumed: false,
        });

        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: orgId,
            createdByUserId: submitter.userId,
        });
        await harness.showcaseHelper.setSubmitGateWaived(draft.entryId, true);

        const queueRes = await harness.queueEntry(submitter.accessToken, orgId, draft.entryId, "free");
        expect(queueRes.status).toBe(200);
        expect(queueRes.body.data?.launchSku).toBe("free");

        const entitlements = await harness.getEntitlements(submitter.accessToken, orgId);
        expect(entitlements.bundledLaunchGrantConsumed).toBe(false);
    });
});