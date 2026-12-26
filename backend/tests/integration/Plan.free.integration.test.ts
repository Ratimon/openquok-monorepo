import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import supertest from "supertest";
import { v4 as uuidv4 } from "uuid";

import { app } from "../../app";
import { config } from "../../config/GlobalConfig";
import { SubscriptionError } from "../../errors/SubscriptionError";
import { EmailService } from "../../services/EmailService";
import { subscriptionGuard, subscriptionService } from "../../services/index";
import { insertTestSocialIntegration } from "../helpers/integrationTestHelper";
import { ACTIVE_ORGANIZATION_COOKIE } from "../../utils/session/sessionCookies";
import { UserTestHelper } from "../helpers/userTestHelper";
import {
    cleanupIntegrationTestUsers,
    signupVerifyAndSignIn as sharedSignupVerifyAndSignIn,
} from "../helpers/integrationAuthTestHelper";
import { activateWorkspace } from "../helpers/workspaceTestHelper";
import { generateRandomVerificationToken } from "../utils/getVerificationTokenStub";
import { planLimitsForTier, SubscriptionSection } from "openquok-common";

const apiPrefix = (config.api as { prefix?: string })?.prefix ?? "/api/v1";
const authPath = `${apiPrefix}/auth`;
const usersPath = `${apiPrefix}/users`;
const settingsPath = `${apiPrefix}/settings`;
const postsPath = `${apiPrefix}/posts`;
const inviteTokenSecret = (config.auth as { inviteTokenSecret?: string } | undefined)?.inviteTokenSecret?.trim();
const itIfInviteSigning = inviteTokenSecret ? it : it.skip;

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase =
    supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.mock("openquok-orchestrator", () => ({
    __esModule: true,
    runScheduledSocialPostOrchestration: jest.fn().mockResolvedValue(true),
}));

/**
 * FREE tier caps from the shared plan catalog (`planLimitsForTier("FREE")`):
 * - zero workspaces cap skips create-workspace enforcement (signup default org still allowed)
 * - launch-friendly channel and media caps; no scheduled posts; one seat (owner) per workspace
 *
 * Channel and media enforcement: {@link ./Plan.free.channels.integration.test.ts},
 * {@link ./Plan.free.media.integration.test.ts}.
 *
 * Policy checks run when Stripe billing is configured; this suite forces billing on via a spy
 * and leaves organizations without a paid `organization_subscriptions` row (resolved tier FREE).
 */
describeIfSupabase("FREE plan subscription limits (integration)", () => {
    const adminSupabase = createClient(supabaseUrl!, supabaseSecretKey!) as SupabaseClient;
    const userHelper = new UserTestHelper();

    let getVerificationTokenSpy: jest.SpyInstance;
    let verificationToken: string;
    let emailSendSpy: jest.SpyInstance;
    let billingEnabledSpy: jest.SpyInstance;

    beforeAll(() => {
        verificationToken = generateRandomVerificationToken();
        getVerificationTokenSpy = jest
            .spyOn(EmailService.prototype, "generateVerificationToken")
            .mockImplementation(() => verificationToken);
        emailSendSpy = jest.spyOn(EmailService.prototype, "send").mockResolvedValue(undefined);
    });

    afterAll(async () => {
        await userHelper.cleanAll();
        getVerificationTokenSpy?.mockRestore();
        emailSendSpy?.mockRestore();
    });

    beforeEach(() => {
        billingEnabledSpy = jest.spyOn(subscriptionService, "billingEnabled").mockReturnValue(true);
    });

    afterEach(async () => {
        billingEnabledSpy?.mockRestore();
        await cleanupIntegrationTestUsers(userHelper);
    });

    async function signupVerifyAndSignIn(payload: {
        email: string;
        password: string;
        fullName: string;
    }): Promise<{ accessToken: string }> {
        const { accessToken } = await sharedSignupVerifyAndSignIn(
            app,
            userHelper,
            authPath,
            verificationToken,
            payload
        );

        const meRes = await supertest(app)
            .get(`${usersPath}/me`)
            .set("Authorization", `Bearer ${accessToken}`);
        expect(meRes.status).toBe(200);

        return { accessToken };
    }

    async function firstOrganizationId(accessToken: string): Promise<string> {
        const listRes = await supertest(app).get(settingsPath).set("Authorization", `Bearer ${accessToken}`);
        expect(listRes.status).toBe(200);
        const orgId = listRes.body?.data?.[0]?.id as string;
        expect(orgId).toBeDefined();
        return orgId;
    }

    it("blocks creating another workspace when FREE owned workspaces cap is 1", async () => {
        const freeLimits = planLimitsForTier("FREE");
        expect(freeLimits.workspaces).toBe(0);
        const ownedWorkspaceCap = subscriptionService.resolveOwnedWorkspaceCap(null);
        expect(ownedWorkspaceCap).toBe(1);

        const payload = userHelper.setupTestUser1();
        const { accessToken } = await signupVerifyAndSignIn(payload);

        const listRes = await supertest(app).get(settingsPath).set("Authorization", `Bearer ${accessToken}`);
        expect(listRes.status).toBe(200);
        expect(listRes.body?.data).toHaveLength(ownedWorkspaceCap);

        const createRes = await supertest(app)
            .post(settingsPath)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ name: "Second workspace", description: null });

        expect(createRes.status).toBe(402);
        expect(createRes.body?.success).toBe(false);
        expect(createRes.body?.error?.section).toBe("workspaces");

        const listAfterRes = await supertest(app)
            .get(settingsPath)
            .set("Authorization", `Bearer ${accessToken}`);
        expect(listAfterRes.status).toBe(200);
        expect(listAfterRes.body?.data).toHaveLength(ownedWorkspaceCap);
    });

    itIfInviteSigning(
        "returns error when a FREE workspace admin tries to invite another member (no seats)",
        async () => {
            const payload = userHelper.setupTestUser1();
            const { accessToken } = await signupVerifyAndSignIn(payload);
            const orgId = await firstOrganizationId(accessToken);
            await activateWorkspace(accessToken, orgId);

            const inviteeEmail = `invitee-${uuidv4()}@test.com`.toLowerCase();
            const res = await supertest(app)
                .post(`${settingsPath}/team`)
                .set("Authorization", `Bearer ${accessToken}`)
                .set("Cookie", [`${ACTIVE_ORGANIZATION_COOKIE}=${orgId}`])
                .send({
                    email: inviteeEmail,
                    workspaceRole: "user",
                    sendEmail: false,
                });

            expect(res.status).toBe(402);
            expect(res.body?.success).toBe(false);
            expect(res.body?.error?.section).toBe("team_members_per_workspace");
        }
    );

    it("blocks scheduling a post when FREE posts_per_month cap is 0", async () => {
        const freeLimits = planLimitsForTier("FREE");
        const postsCap = freeLimits.posts_per_month;
        expect(postsCap).toBe(0);

        const payload = userHelper.setupTestUser1();
        const { accessToken } = await signupVerifyAndSignIn(payload);
        const orgId = await firstOrganizationId(accessToken);

        const { integrationId } = await insertTestSocialIntegration(adminSupabase, orgId, {
            internalId: "free-posts-cap-channel",
        });

        await expect(
            subscriptionGuard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId: orgId,
                delta: 0,
            })
        ).resolves.toBeUndefined();

        await expect(
            subscriptionGuard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId: orgId,
                delta: 1,
            })
        ).rejects.toBeInstanceOf(SubscriptionError);

        const findSlot = await supertest(app)
            .get(`${postsPath}/find-slot`)
            .query({ organizationId: orgId })
            .set("Authorization", `Bearer ${accessToken}`);
        expect(findSlot.status).toBe(200);
        const scheduledAt = findSlot.body?.data?.date as string;
        expect(scheduledAt).toBeDefined();

        const createRes = await supertest(app)
            .post(postsPath)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                organizationId: orgId,
                body: "Should be blocked on FREE plan",
                integrationIds: [integrationId],
                isGlobal: true,
                scheduledAt,
                tagNames: [],
                status: "scheduled",
            });

        expect(createRes.status).toBe(402);
        expect(createRes.body?.success).toBe(false);
        expect(createRes.body?.error?.section).toBe("posts_per_month");
    });
});
