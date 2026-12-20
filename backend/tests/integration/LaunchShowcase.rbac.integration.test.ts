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

describeIfSupabase("Launch showcase RBAC (integration)", () => {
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

    it("prevents following your own workspace listing", async () => {
        const owner = await harness.signupUser();
        const ownerOrgId = await harness.firstOrganizationId(owner.accessToken);
        const own = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
        });

        const followRes = await supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/entries/${own.entryId}/follow`)
            .set("Authorization", `Bearer ${owner.accessToken}`);
        expect(followRes.status).toBe(400);
        expect(String(followRes.body?.message ?? "")).toMatch(/cannot follow your own/i);
    });

    it("allows following another workspace approved listing", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const viewer = await harness.signupUser();
        const followRes = await supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/entries/${chart.entryId}/follow`)
            .set("Authorization", `Bearer ${viewer.accessToken}`);
        expect(followRes.status).toBe(200);
    });

    it("returns not found when queueing a listing outside the member workspace", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const hostDraft = await harness.showcaseHelper.createDraftEntry({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const attacker = await harness.signupUser();
        const attackerOrgId = await harness.firstOrganizationId(attacker.accessToken);
        expect(attackerOrgId).not.toBe(hostOrgId);

        const queueRes = await harness.queueEntry(attacker.accessToken, attackerOrgId, hostDraft.entryId);
        expect(queueRes.status).toBe(404);
    });

    it("requires workspace membership to post a community note", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const stranger = await harness.signupUser();
        const strangerOrgId = await harness.firstOrganizationId(stranger.accessToken);

        const okRes = await harness.postQualifyingNote(
            stranger.accessToken,
            strangerOrgId,
            chart.postGroupId
        );
        expect(okRes.status).toBe(201);

        const foreignOrgId = hostOrgId;
        const badRes = await harness.postQualifyingNote(
            stranger.accessToken,
            foreignOrgId,
            chart.postGroupId
        );
        expect(badRes.status).toBe(403);
    });
});