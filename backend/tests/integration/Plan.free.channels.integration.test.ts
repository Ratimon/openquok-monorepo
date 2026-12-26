import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import supertest from "supertest";
import { v4 as uuidv4 } from "uuid";

import { app } from "../../app";
import { config } from "../../config/GlobalConfig";
import { EmailService } from "../../services/EmailService";
import {
    integrationManager,
    integrationService,
    refreshIntegrationService,
    subscriptionGuard,
    subscriptionService,
} from "../../services/index";
import { cacheServiceConnection } from "../../connections/index";
import type { AuthTokenDetails, SocialProvider } from "../../integrations/social.integrations.interface";
import {
    seedSocialConnectOAuthState,
    seedSocialIntegrations,
    stubInMemorySocialConnectCache,
} from "../helpers/integrationTestHelper";
import { UserTestHelper } from "../helpers/userTestHelper";
import {
    cleanupIntegrationTestUsers,
    signupVerifyAndSignIn as sharedSignupVerifyAndSignIn,
} from "../helpers/integrationAuthTestHelper";
import { generateRandomVerificationToken } from "../utils/getVerificationTokenStub";
import {
    FREE_LAUNCH_CHANNELS_PER_WORKSPACE,
    planLimitsForTier,
    SubscriptionSection,
} from "openquok-common";
import { SubscriptionError } from "../../errors/SubscriptionError";

const apiPrefix = (config.api as { prefix?: string })?.prefix ?? "/api/v1";
const authPath = `${apiPrefix}/auth`;
const usersPath = `${apiPrefix}/users`;
const settingsPath = `${apiPrefix}/settings`;
const integrationsPath = `${apiPrefix}/integrations`;
const SOCIAL_CONNECT_PROVIDER = "threads";

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase =
    supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.mock("openquok-orchestrator", () => ({
    __esModule: true,
    runScheduledSocialPostOrchestration: jest.fn().mockResolvedValue(true),
}));

describeIfSupabase("FREE plan channels (integration)", () => {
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

    function mockSocialConnectOAuth(internalId: string, name: string) {
        const mockAuthDetails = (): AuthTokenDetails => ({
            id: internalId,
            accessToken: "mock-access-token",
            refreshToken: "mock-refresh-token",
            expiresIn: 3600,
            name,
            username: "mock-user",
            additionalSettings: [],
        });
        const mockAuthenticate = jest.fn(
            async (_params: { code: string; codeVerifier: string; refresh?: string }) =>
                mockAuthDetails()
        );
        const getSocialIntegrationSpy = jest
            .spyOn(integrationManager, "getSocialIntegration")
            .mockImplementation((identifier: string) => {
                if (identifier !== SOCIAL_CONNECT_PROVIDER) return undefined;
                return {
                    identifier: SOCIAL_CONNECT_PROVIDER,
                    name: "Threads",
                    editor: "normal",
                    isBetweenSteps: false,
                    scopes: [],
                    maxLength: () => 10_000,
                    authenticate: mockAuthenticate,
                } as unknown as SocialProvider;
            });
        const refreshWorkflowSpy = jest
            .spyOn(refreshIntegrationService, "startRefreshWorkflow")
            .mockResolvedValue(false);
        const oauthCacheStub = stubInMemorySocialConnectCache();
        return { mockAuthenticate, getSocialIntegrationSpy, refreshWorkflowSpy, oauthCacheStub };
    }

    it("catalog FREE channel cap matches launch allowance", () => {
        const freeLimits = planLimitsForTier("FREE");
        expect(freeLimits.channel_per_workspace).toBe(FREE_LAUNCH_CHANNELS_PER_WORKSPACE);
        expect(FREE_LAUNCH_CHANNELS_PER_WORKSPACE).toBe(3);
    });

    it("allows the first social connect while under FREE channel cap", async () => {
        const payload = userHelper.setupTestUser1();
        const { accessToken } = await signupVerifyAndSignIn(payload);
        const orgId = await firstOrganizationId(accessToken);

        await expect(
            subscriptionGuard.assert(SubscriptionSection.CHANNEL_PER_WORKSPACE, {
                scope: "workspaceWithReconnect",
                organizationId: orgId,
                reconnectInternalId: "free-first-channel",
            })
        ).resolves.toBeUndefined();

        const mocks = mockSocialConnectOAuth("free-first-channel", "First FREE channel");
        try {
            const state = `free-first-connect-${uuidv4()}`;
            await seedSocialConnectOAuthState(cacheServiceConnection, orgId, state);

            const connectRes = await supertest(app)
                .post(`${integrationsPath}/social-connect/${SOCIAL_CONNECT_PROVIDER}`)
                .set("Authorization", `Bearer ${accessToken}`)
                .send({
                    state,
                    code: "mock-oauth-code",
                    timezone: "0",
                });

            expect(connectRes.status).toBe(200);
            expect(connectRes.body?.success).toBe(true);

            const channels = await integrationService.listByOrganization(orgId);
            expect(channels).toHaveLength(1);
        } finally {
            mocks.oauthCacheStub.restore();
            mocks.getSocialIntegrationSpy.mockRestore();
            mocks.refreshWorkflowSpy.mockRestore();
        }
    });

    it("blocks a new social channel when FREE channel cap is reached", async () => {
        const channelCap = planLimitsForTier("FREE").channel_per_workspace;
        expect(channelCap).toBe(FREE_LAUNCH_CHANNELS_PER_WORKSPACE);

        const payload = userHelper.setupTestUser1();
        const { accessToken } = await signupVerifyAndSignIn(payload);
        const orgId = await firstOrganizationId(accessToken);

        const { internalIds } = await seedSocialIntegrations(adminSupabase, orgId, {
            count: channelCap,
            internalIdPrefix: "free-cap",
        });
        expect(internalIds).toHaveLength(channelCap);

        await expect(
            subscriptionGuard.assert(SubscriptionSection.CHANNEL_PER_WORKSPACE, {
                scope: "workspaceWithReconnect",
                organizationId: orgId,
                reconnectInternalId: "free-fourth-channel",
            })
        ).rejects.toBeInstanceOf(SubscriptionError);

        const mocks = mockSocialConnectOAuth("free-fourth-channel", "Blocked fourth channel");
        try {
            const blockedState = `free-cap-blocked-${uuidv4()}`;
            await seedSocialConnectOAuthState(cacheServiceConnection, orgId, blockedState);

            const blockedRes = await supertest(app)
                .post(`${integrationsPath}/social-connect/${SOCIAL_CONNECT_PROVIDER}`)
                .set("Authorization", `Bearer ${accessToken}`)
                .send({
                    state: blockedState,
                    code: "mock-oauth-code",
                    timezone: "0",
                });

            expect(blockedRes.status).toBe(402);
            expect(blockedRes.body?.success).toBe(false);
            expect(blockedRes.body?.error?.section).toBe("channel_per_workspace");
            expect(mocks.mockAuthenticate).toHaveBeenCalledTimes(1);

            const afterBlocked = await integrationService.listByOrganization(orgId);
            expect(afterBlocked).toHaveLength(channelCap);
        } finally {
            mocks.oauthCacheStub.restore();
            mocks.getSocialIntegrationSpy.mockRestore();
            mocks.refreshWorkflowSpy.mockRestore();
        }
    });
});