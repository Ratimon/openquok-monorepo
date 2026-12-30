import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import supertest from "supertest";

import { app } from "../../app";
import { config } from "../../config/GlobalConfig";
import {
    LaunchShowcaseIntegrationHarness,
    launchShowcaseIntegrationPaths,
} from "../helpers/launchShowcaseIntegrationHarness";

const apiPrefix = (config.api as { prefix?: string })?.prefix ?? "/api/v1";
const launchShowcasePath = `${apiPrefix}/launch-showcase`;

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase = supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.setTimeout(90_000);

describeIfSupabase("Launch showcase approved listing second chart post (integration)", () => {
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

    async function listNotes(accessToken: string, postGroupId: string) {
        return supertest(app)
            .get(`${launchShowcaseIntegrationPaths.launchShowcase}/post-groups/${postGroupId}/notes`)
            .set("Authorization", `Bearer ${accessToken}`);
    }

    async function getSubmitGate(
        accessToken: string,
        organizationId: string,
        entryId?: string
    ): Promise<{ canQueue: boolean; noteSatisfied: boolean; ratingSatisfied: boolean }> {
        const query: { organizationId: string; entryId?: string } = { organizationId };
        if (entryId) query.entryId = entryId;
        const res = await supertest(app)
            .get(`${launchShowcasePath}/entries/submit-gate`)
            .query(query)
            .set("Authorization", `Bearer ${accessToken}`);
        expect(res.status).toBe(200);
        return res.body.data;
    }

    async function rateNote(
        accessToken: string,
        noteId: string,
        rating: "helpful" | "somewhat_helpful" | "not_helpful" = "helpful"
    ): Promise<void> {
        const res = await supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/notes/${noteId}/ratings`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ rating });
        expect(res.status).toBe(200);
    }

    it("keeps community notes scoped per post group when the owner adds a second Facebook chart post", async () => {
        const owner = await harness.signupUser();
        const ownerOrgId = await harness.firstOrganizationId(owner.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
            platform: "facebook",
            providerIdentifier: "facebook",
            caption: "First Facebook launch post for community note tests",
        });
        const secondGroupId = await harness.showcaseHelper.addOnChartPostGroupToEntry({
            entryId: chart.entryId,
            integrationId: chart.integrationId,
            platform: "facebook",
            caption: "Second Facebook chart post after approval",
            publishedAt: new Date(Date.now() + 60_000).toISOString(),
        });

        const visitor = await harness.signupUser();
        const visitorOrgId = await harness.firstOrganizationId(visitor.accessToken);

        const firstNoteRes = await harness.postQualifyingNote(
            visitor.accessToken,
            visitorOrgId,
            chart.postGroupId,
            { body: "Community note on the original Facebook chart post group." }
        );
        expect(firstNoteRes.status).toBe(201);

        const secondNoteRes = await harness.postQualifyingNote(
            visitor.accessToken,
            visitorOrgId,
            secondGroupId,
            { body: "Community note on the follow-up Facebook chart post group." }
        );
        expect(secondNoteRes.status).toBe(201);

        const firstList = await listNotes(visitor.accessToken, chart.postGroupId);
        expect(firstList.status).toBe(200);
        const firstBodies = (firstList.body.data as { body: string }[]).map((n) => n.body);
        expect(firstBodies).toContain("Community note on the original Facebook chart post group.");
        expect(firstBodies).not.toContain("Community note on the follow-up Facebook chart post group.");

        const secondList = await listNotes(visitor.accessToken, secondGroupId);
        expect(secondList.status).toBe(200);
        const secondBodies = (secondList.body.data as { body: string }[]).map((n) => n.body);
        expect(secondBodies).toContain("Community note on the follow-up Facebook chart post group.");
        expect(secondBodies).not.toContain("Community note on the original Facebook chart post group.");
    });

    it("ignores the listing owner's note on their own second approved chart post for submit gate", async () => {
        const owner = await harness.signupUser();
        const ownerOrgId = await harness.firstOrganizationId(owner.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
            platform: "facebook",
            providerIdentifier: "facebook",
        });
        const secondGroupId = await harness.showcaseHelper.addOnChartPostGroupToEntry({
            entryId: chart.entryId,
            integrationId: chart.integrationId,
            platform: "facebook",
        });

        await harness.postQualifyingNote(owner.accessToken, ownerOrgId, secondGroupId);

        const gate = await getSubmitGate(owner.accessToken, ownerOrgId);
        expect(gate.noteSatisfied).toBe(false);
        expect(gate.canQueue).toBe(false);
    });

    it("does not credit a note on an earlier approved post when queueing a new draft listing", async () => {
        const outsider = await harness.signupUser();
        const outsiderOrgId = await harness.firstOrganizationId(outsider.accessToken);
        const peer = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: outsiderOrgId,
            createdByUserId: outsider.userId,
        });

        const owner = await harness.signupUser();
        const ownerOrgId = await harness.firstOrganizationId(owner.accessToken);
        const approved = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
            platform: "facebook",
            providerIdentifier: "facebook",
        });
        await harness.showcaseHelper.addOnChartPostGroupToEntry({
            entryId: approved.entryId,
            integrationId: approved.integrationId,
            platform: "facebook",
        });
        const newDraft = await harness.showcaseHelper.createDraftChartFixture({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
        });

        const noteAuthor = await harness.signupUser();
        const noteAuthorOrgId = await harness.firstOrganizationId(noteAuthor.accessToken);
        const peerNoteId = (
            await harness.postQualifyingNote(noteAuthor.accessToken, noteAuthorOrgId, peer.postGroupId)
        ).body.data.id as string;

        await harness.postQualifyingNote(
            owner.accessToken,
            ownerOrgId,
            approved.postGroupId,
            { body: "Owner note on first approved Facebook post should not unlock draft gate." }
        );
        await rateNote(owner.accessToken, peerNoteId);

        const gate = await getSubmitGate(owner.accessToken, ownerOrgId, newDraft.entryId);
        expect(gate.noteSatisfied).toBe(false);
        expect(gate.canQueue).toBe(false);
    });

    it("opens submit gate using community activity on the second chart post group of another workspace", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
            platform: "facebook",
            providerIdentifier: "facebook",
        });
        const secondGroupId = await harness.showcaseHelper.addOnChartPostGroupToEntry({
            entryId: chart.entryId,
            integrationId: chart.integrationId,
            platform: "facebook",
        });

        const noteAuthor = await harness.signupUser();
        const noteAuthorOrgId = await harness.firstOrganizationId(noteAuthor.accessToken);
        const noteId = (
            await harness.postQualifyingNote(noteAuthor.accessToken, noteAuthorOrgId, secondGroupId)
        ).body.data.id as string;

        const submitter = await harness.signupUser();
        const submitterOrgId = await harness.firstOrganizationId(submitter.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        await harness.postQualifyingNote(submitter.accessToken, submitterOrgId, secondGroupId);
        await rateNote(submitter.accessToken, noteId);

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(gate.noteSatisfied).toBe(true);
        expect(gate.ratingSatisfied).toBe(true);
        expect(gate.canQueue).toBe(true);
    });

    it("rejects owner ratings on community notes attached to their second approved chart post", async () => {
        const owner = await harness.signupUser();
        const ownerOrgId = await harness.firstOrganizationId(owner.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
            platform: "facebook",
            providerIdentifier: "facebook",
        });
        const secondGroupId = await harness.showcaseHelper.addOnChartPostGroupToEntry({
            entryId: chart.entryId,
            integrationId: chart.integrationId,
            platform: "facebook",
        });

        const visitor = await harness.signupUser();
        const visitorOrgId = await harness.firstOrganizationId(visitor.accessToken);
        const noteId = (
            await harness.postQualifyingNote(visitor.accessToken, visitorOrgId, secondGroupId)
        ).body.data.id as string;

        const rateRes = await supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/notes/${noteId}/ratings`)
            .set("Authorization", `Bearer ${owner.accessToken}`)
            .send({ rating: "helpful" });
        expect(rateRes.status).toBe(400);
    });
});