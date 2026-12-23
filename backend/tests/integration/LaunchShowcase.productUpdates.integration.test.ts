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

jest.setTimeout(120_000);

describeIfSupabase("Launch showcase product updates (integration)", () => {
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

    it("returns an empty updates feed for approved listings and hides non-approved products", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const listRes = await harness.listProductUpdates(chart.slug);
        expect(listRes.status).toBe(200);
        expect(listRes.body?.success).toBe(true);
        expect(listRes.body?.data?.totalCount).toBe(0);
        expect(listRes.body?.data?.updates).toEqual([]);
        expect(listRes.body?.data?.viewerCanPost).toBe(false);

        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });
        const draftList = await harness.listProductUpdates(draft.slug);
        expect(draftList.status).toBe(404);
    });

    it("allows workspace members to post updates and blocks outsiders or non-approved entries", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const createRes = await harness.createProductUpdate(host.accessToken, hostOrgId, chart.entryId, {
            title: "Ship week",
            body: "We launched charts v2",
        });
        expect(createRes.status).toBe(201);
        expect(createRes.body?.data?.body).toBe("We launched charts v2");

        const anchorRes = await harness.createProductUpdate(host.accessToken, hostOrgId, chart.entryId, {
            body: '<p>See <a href="https://example.com">release notes</a> today.</p>',
        });
        expect(anchorRes.status).toBe(201);
        expect(anchorRes.body?.data?.body).not.toMatch(/<a\b/i);
        expect(anchorRes.body?.data?.body).toContain("release notes");

        const stranger = await harness.signupUser();
        const strangerOrgId = await harness.firstOrganizationId(stranger.accessToken);
        const forbidden = await harness.createProductUpdate(
            stranger.accessToken,
            strangerOrgId,
            chart.entryId,
            { body: "Should not post" }
        );
        expect(forbidden.status).toBe(404);

        const draft = await harness.showcaseHelper.createDraftEntry({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });
        const draftPost = await harness.createProductUpdate(host.accessToken, hostOrgId, draft.entryId, {
            body: "Draft listing update",
        });
        expect(draftPost.status).toBe(404);
    });

    it("notifies followers in-app when a workspace member posts an update without sending email", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const follower = await harness.signupUser();
        const followerOrgId = await harness.firstOrganizationId(follower.accessToken);
        const followRes = await harness.followEntry(follower.accessToken, chart.entryId);
        expect(followRes.status).toBe(200);

        const emailCallsBefore = harness.getEmailSendCallCount();
        const createRes = await harness.createProductUpdate(host.accessToken, hostOrgId, chart.entryId, {
            title: "Roadmap refresh",
            body: "Followers should see this",
        });
        expect(createRes.status).toBe(201);

        const expectedLink = `/products/${chart.slug}#updates`;
        const notification = await harness.waitForOrgNotification(followerOrgId, {
            link: expectedLink,
            contentSubstring: "Roadmap refresh",
        });
        expect(notification.content.length).toBeGreaterThan(0);
        expect(harness.getEmailSendCallCount()).toBe(emailCallsBefore);
    });

    it("requires authentication to comment and supports replies on updates", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });
        const updateRes = await harness.createProductUpdate(host.accessToken, hostOrgId, chart.entryId, {
            body: "Update with comments",
        });
        expect(updateRes.status).toBe(201);
        const updateId = updateRes.body?.data?.id as string;

        const unauth = await supertest(app)
            .post(
                `${launchShowcaseIntegrationPaths.launchShowcase}/product-updates/${updateId}/comments`
            )
            .send({ body: "No auth" });
        expect(unauth.status).toBe(401);

        const commenter = await harness.signupUser();
        const commentRes = await harness.createProductUpdateComment(
            commenter.accessToken,
            updateId,
            "Congrats on the launch"
        );
        expect(commentRes.status).toBe(201);
        const commentId = commentRes.body?.data?.id as string;

        const replier = await harness.signupUser();
        const replyRes = await harness.replyToProductUpdateComment(
            replier.accessToken,
            commentId,
            "Thanks for the support"
        );
        expect(replyRes.status).toBe(201);
        expect(replyRes.body?.data?.body).toBe("Thanks for the support");

        const listRes = await harness.listProductUpdates(chart.slug);
        expect(listRes.status).toBe(200);
        const update = listRes.body?.data?.updates?.[0];
        expect(update?.comments?.[0]?.id).toBe(commentId);
        expect(update?.comments?.[0]?.replies?.[0]?.body).toBe("Thanks for the support");
    });

    it("notifies the parent comment author when someone replies", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });
        const updateRes = await harness.createProductUpdate(host.accessToken, hostOrgId, chart.entryId, {
            body: "Reply notify test",
        });
        const updateId = updateRes.body?.data?.id as string;

        const parentAuthor = await harness.signupUser();
        const parentOrgId = await harness.firstOrganizationId(parentAuthor.accessToken);
        const commentRes = await harness.createProductUpdateComment(
            parentAuthor.accessToken,
            updateId,
            "Parent comment"
        );
        const commentId = commentRes.body?.data?.id as string;

        const replier = await harness.signupUser();
        const replyRes = await harness.replyToProductUpdateComment(
            replier.accessToken,
            commentId,
            "Nested reply"
        );
        expect(replyRes.status).toBe(201);

        const expectedLink = `/products/${chart.slug}#updates`;
        await harness.waitForOrgNotification(parentOrgId, {
            link: expectedLink,
            contentSubstring: "replied to your comment",
        });
    });

    it("toggles likes on updates and comments idempotently", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });
        const updateRes = await harness.createProductUpdate(host.accessToken, hostOrgId, chart.entryId, {
            body: "Like me",
        });
        const updateId = updateRes.body?.data?.id as string;

        const liker = await harness.signupUser();
        const firstLike = await harness.likeProductUpdate(liker.accessToken, updateId);
        expect(firstLike.status).toBe(200);
        expect(firstLike.body?.data?.likeCount).toBe(1);
        expect(firstLike.body?.data?.viewerLiked).toBe(true);

        const duplicateLike = await harness.likeProductUpdate(liker.accessToken, updateId);
        expect(duplicateLike.status).toBe(200);
        expect(duplicateLike.body?.data?.likeCount).toBe(1);

        const unlike = await harness.unlikeProductUpdate(liker.accessToken, updateId);
        expect(unlike.status).toBe(200);
        expect(unlike.body?.data?.likeCount).toBe(0);
        expect(unlike.body?.data?.viewerLiked).toBe(false);

        const commenter = await harness.signupUser();
        const commentRes = await harness.createProductUpdateComment(
            commenter.accessToken,
            updateId,
            "Like this comment"
        );
        const commentId = commentRes.body?.data?.id as string;

        const commentLike = await harness.likeProductUpdateComment(liker.accessToken, commentId);
        expect(commentLike.status).toBe(200);
        expect(commentLike.body?.data?.likeCount).toBe(1);

        const commentUnlike = await harness.unlikeProductUpdateComment(liker.accessToken, commentId);
        expect(commentUnlike.status).toBe(200);
        expect(commentUnlike.body?.data?.likeCount).toBe(0);
    });

    it("lets comment authors delete their comments and rejects strangers", async () => {
        const host = await harness.signupUser();
        const hostOrgId = await harness.firstOrganizationId(host.accessToken);
        const chart = await harness.showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });
        const updateRes = await harness.createProductUpdate(host.accessToken, hostOrgId, chart.entryId, {
            body: "Moderation test",
        });
        const updateId = updateRes.body?.data?.id as string;

        const author = await harness.signupUser();
        const commentRes = await harness.createProductUpdateComment(author.accessToken, updateId, "Delete me");
        const commentId = commentRes.body?.data?.id as string;

        const stranger = await harness.signupUser();
        const forbidden = await harness.deleteProductUpdateComment(stranger.accessToken, commentId);
        expect(forbidden.status).toBe(403);

        const deleted = await harness.deleteProductUpdateComment(author.accessToken, commentId);
        expect(deleted.status).toBe(200);

        const listRes = await harness.listProductUpdates(chart.slug);
        expect(listRes.body?.data?.updates?.[0]?.comments).toEqual([]);
    });
});