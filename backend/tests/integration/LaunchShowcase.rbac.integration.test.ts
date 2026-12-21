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

    it("lists product reviews without authentication", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const listRes = await harness.listProductReviews(chart.slug);
        expect(listRes.status).toBe(200);
        expect(listRes.body?.success).toBe(true);
        expect(listRes.body?.data?.summary).toBeDefined();
        expect(listRes.body?.data?.viewerReview).toBeNull();
    });

    it("requires authentication to save a product review", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const res = await supertest(app)
            .put(harness.productReviewsPath(chart.slug))
            .send({ rating: 5, body: "Great chart" });
        expect(res.status).toBe(401);
    });

    it("prevents workspace members from reviewing their own product", async () => {
        const owner = await harness.signupUser();
        const ownerOrgId = await harness.firstOrganizationId(owner.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: ownerOrgId,
            createdByUserId: owner.userId,
        });

        const res = await harness.upsertProductReview(owner.accessToken, chart.slug, {
            rating: 5,
            body: "Self review",
        });
        expect(res.status).toBe(400);
        expect(String(res.body?.message ?? "")).toMatch(/cannot review your own/i);
    });

    it("upserts a single review per user instead of creating duplicates", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const reviewer = await harness.signupUser();

        const first = await harness.upsertProductReview(reviewer.accessToken, chart.slug, {
            rating: 3,
        });
        expect(first.status).toBe(200);
        const reviewId = first.body?.data?.id as string;
        expect(reviewId).toBeDefined();

        const second = await harness.upsertProductReview(reviewer.accessToken, chart.slug, {
            rating: 5,
            body: "Updated after more use",
        });
        expect(second.status).toBe(200);
        expect(second.body?.data?.id).toBe(reviewId);
        expect(second.body?.data?.rating).toBe(5);

        const rowCount = await harness.countProductReviewsForAuthor(chart.entryId, reviewer.userId);
        expect(rowCount).toBe(1);

        const listRes = await harness.listProductReviews(chart.slug, reviewer.accessToken);
        expect(listRes.status).toBe(200);
        expect(listRes.body?.data?.summary?.ratingCount).toBe(1);
        expect(listRes.body?.data?.viewerReview?.rating).toBe(5);
        expect(listRes.body?.data?.viewerReview?.body).toBe("Updated after more use");
    });

    it("allows the product workspace to reply but blocks strangers", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const reviewer = await harness.signupUser();
        const reviewRes = await harness.upsertProductReview(reviewer.accessToken, chart.slug, {
            rating: 4,
            body: "Solid tool",
        });
        expect(reviewRes.status).toBe(200);
        const reviewId = reviewRes.body?.data?.id as string;

        const stranger = await harness.signupUser();
        const forbidden = await harness.replyToProductReview(
            stranger.accessToken,
            reviewId,
            "Thanks from a random user"
        );
        expect(forbidden.status).toBe(403);

        const makerReply = await harness.replyToProductReview(
            host.accessToken,
            reviewId,
            "Thanks for the feedback"
        );
        expect(makerReply.status).toBe(200);
        expect(makerReply.body?.data?.body).toBe("Thanks for the feedback");
    });

    it("prevents duplicate reports and blocks self or workspace reports", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const reviewer = await harness.signupUser();
        const reviewRes = await harness.upsertProductReview(reviewer.accessToken, chart.slug, {
            rating: 2,
            body: "Not for me",
        });
        expect(reviewRes.status).toBe(200);
        const reviewId = reviewRes.body?.data?.id as string;

        const selfReport = await harness.reportProductReview(
            reviewer.accessToken,
            reviewId,
            "spam"
        );
        expect(selfReport.status).toBe(400);
        expect(String(selfReport.body?.message ?? "")).toMatch(/cannot report your own/i);

        const orgReport = await harness.reportProductReview(host.accessToken, reviewId);
        expect(orgReport.status).toBe(400);
        expect(String(orgReport.body?.message ?? "")).toMatch(/cannot report reviews on their listing/i);

        const reporter = await harness.signupUser();
        const firstReport = await harness.reportProductReview(reporter.accessToken, reviewId, "spam");
        expect(firstReport.status).toBe(200);

        const repeatReport = await harness.reportProductReview(
            reporter.accessToken,
            reviewId,
            "spam again"
        );
        expect(repeatReport.status).toBe(400);
        expect(String(repeatReport.body?.message ?? "")).toMatch(/already reported/i);
    });
});