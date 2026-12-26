import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import supertest from "supertest";

import { config } from "../../config/GlobalConfig";
import { LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY } from "../helpers/launchShowcaseTestHelper";
import {
    LaunchShowcaseIntegrationHarness,
    launchShowcaseIntegrationPaths,
} from "../helpers/launchShowcaseIntegrationHarness";
import { app } from "../../app";

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase = supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.setTimeout(90_000);

describeIfSupabase("Launch showcase community notes (integration)", () => {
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

    it("rejects community note answers shorter than 20 characters", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const author = await harness.signupUser();
        const authorOrgId = await harness.firstOrganizationId(author.accessToken);

        const res = await harness.postQualifyingNote(
            author.accessToken,
            authorOrgId,
            chart.postGroupId,
            { body: "Too short note" }
        );
        expect(res.status).toBe(400);
    });

    it("rejects notes on post groups that belong to non-approved listings", async () => {
        const owner = await harness.signupUser();
        const ownerOrgId = await harness.firstOrganizationId(owner.accessToken);
        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
        });
        const draftGroupId = await harness.showcaseHelper.createDraftListingPostGroup(draft.entryId);

        const res = await harness.postQualifyingNote(owner.accessToken, ownerOrgId, draftGroupId);
        expect(res.status).toBe(404);
    });

    it("creates a note on an approved chart post and lists it", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
            caption: "Visible caption for community integration test",
        });

        const author = await harness.signupUser();
        const authorOrgId = await harness.firstOrganizationId(author.accessToken);

        const createRes = await harness.postQualifyingNote(
            author.accessToken,
            authorOrgId,
            chart.postGroupId
        );
        expect(createRes.status).toBe(201);
        expect(createRes.body.data?.body).toBe(LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY);
        expect(createRes.body.data?.promptKey).toBe("why_working");

        const listRes = await supertest(app)
            .get(
                `${launchShowcaseIntegrationPaths.launchShowcase}/post-groups/${chart.postGroupId}/notes`
            )
            .set("Authorization", `Bearer ${author.accessToken}`);
        expect(listRes.status).toBe(200);
        const notes = listRes.body.data as {
            body: string;
            authorUserId: string;
            author: { userId: string };
        }[];
        const match = notes.find(
            (n) => n.authorUserId === author.userId && n.body.includes("helpful")
        );
        expect(match).toBeDefined();
        expect(match?.author.userId).toBe(author.userId);
    });

    it("rejects notes posted under the listed business profile identity", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const author = await harness.signupUser();
        const authorOrgId = await harness.firstOrganizationId(author.accessToken);

        const res = await harness.postQualifyingNote(
            author.accessToken,
            authorOrgId,
            chart.postGroupId,
            { authorProductProfileId: chart.productProfileId }
        );
        expect(res.status).toBe(400);
        expect(String(res.body?.message ?? "")).toMatch(/listed business/i);
    });

    it("allows rating a community note on an approved chart post", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const author = await harness.signupUser();
        const authorOrgId = await harness.firstOrganizationId(author.accessToken);
        const createRes = await harness.postQualifyingNote(
            author.accessToken,
            authorOrgId,
            chart.postGroupId
        );
        expect(createRes.status).toBe(201);
        const noteId = createRes.body.data.id as string;

        const rater = await harness.signupUser();
        const rateRes = await supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/notes/${noteId}/ratings`)
            .set("Authorization", `Bearer ${rater.accessToken}`)
            .send({ rating: "helpful" });
        expect(rateRes.status).toBe(200);
        expect(rateRes.body.success).toBe(true);

        const listRes = await supertest(app)
            .get(
                `${launchShowcaseIntegrationPaths.launchShowcase}/post-groups/${chart.postGroupId}/notes`
            )
            .set("Authorization", `Bearer ${rater.accessToken}`);
        expect(listRes.status).toBe(200);
        const rated = (listRes.body.data as { id: string; viewerRating: string | null }[]).find(
            (n) => n.id === noteId
        );
        expect(rated?.viewerRating).toBe("helpful");
    });

    it("aggregates note score and rating count for chart ranking", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const author = await harness.signupUser();
        const authorOrgId = await harness.firstOrganizationId(author.accessToken);
        const createRes = await harness.postQualifyingNote(
            author.accessToken,
            authorOrgId,
            chart.postGroupId
        );
        expect(createRes.status).toBe(201);
        const noteId = createRes.body.data.id as string;

        const raterA = await harness.signupUser();
        const raterB = await harness.signupUser();
        expect(
            (
                await supertest(app)
                    .post(`${launchShowcaseIntegrationPaths.launchShowcase}/notes/${noteId}/ratings`)
                    .set("Authorization", `Bearer ${raterA.accessToken}`)
                    .send({ rating: "helpful" })
            ).status
        ).toBe(200);
        expect(
            (
                await supertest(app)
                    .post(`${launchShowcaseIntegrationPaths.launchShowcase}/notes/${noteId}/ratings`)
                    .set("Authorization", `Bearer ${raterB.accessToken}`)
                    .send({ rating: "somewhat_helpful" })
            ).status
        ).toBe(200);

        const listRes = await supertest(app)
            .get(
                `${launchShowcaseIntegrationPaths.launchShowcase}/post-groups/${chart.postGroupId}/notes`
            )
            .set("Authorization", `Bearer ${raterB.accessToken}`);
        expect(listRes.status).toBe(200);
        const listed = listRes.body.data as {
            id: string;
            score: number;
            ratingCount: number;
        }[];
        const note = listed.find((row) => row.id === noteId);
        expect(note?.ratingCount).toBe(2);
        expect(note?.score).toBe(1);
    });

    it("rejects a second rating on the same note by the same user", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const author = await harness.signupUser();
        const authorOrgId = await harness.firstOrganizationId(author.accessToken);
        const createRes = await harness.postQualifyingNote(
            author.accessToken,
            authorOrgId,
            chart.postGroupId
        );
        expect(createRes.status).toBe(201);
        const noteId = createRes.body.data.id as string;

        const rater = await harness.signupUser();
        const first = await supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/notes/${noteId}/ratings`)
            .set("Authorization", `Bearer ${rater.accessToken}`)
            .send({ rating: "helpful" });
        expect(first.status).toBe(200);

        const duplicate = await supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/notes/${noteId}/ratings`)
            .set("Authorization", `Bearer ${rater.accessToken}`)
            .send({ rating: "not_helpful" });
        expect(duplicate.status).toBe(400);
        expect(String(duplicate.body?.message ?? "")).toMatch(/already rated/i);
    });
});