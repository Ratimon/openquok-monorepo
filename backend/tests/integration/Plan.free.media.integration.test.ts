import supertest from "supertest";

import { app } from "../../app";
import { config } from "../../config/GlobalConfig";
import { SubscriptionError } from "../../errors/SubscriptionError";
import { EmailService } from "../../services/EmailService";
import { subscriptionService } from "../../services/index";
import { storageR2Repository } from "../../repositories/index";
import { UserTestHelper } from "../helpers/userTestHelper";
import {
    cleanupIntegrationTestUsers,
    signupVerifyAndSignIn as sharedSignupVerifyAndSignIn,
} from "../helpers/integrationAuthTestHelper";
import { generateRandomVerificationToken } from "../utils/getVerificationTokenStub";
import {
    FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE,
    planLimitsForTier,
} from "openquok-common";

const apiPrefix = (config.api as { prefix?: string })?.prefix ?? "/api/v1";
const authPath = `${apiPrefix}/auth`;
const usersPath = `${apiPrefix}/users`;
const settingsPath = `${apiPrefix}/settings`;
const mediaPath = `${apiPrefix}/media`;
const billingPath = `${apiPrefix}/billing`;

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase =
    supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.mock("openquok-orchestrator", () => ({
    __esModule: true,
    runScheduledSocialPostOrchestration: jest.fn().mockResolvedValue(true),
}));

describeIfSupabase("FREE plan media storage (integration)", () => {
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

    it("catalog FREE media cap is 10 MiB for launch assets", () => {
        const freeLimits = planLimitsForTier("FREE");
        expect(freeLimits.media_storage_bytes_per_workspace).toBe(
            FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE
        );
        expect(FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE).toBe(10 * 1024 * 1024);
    });

    it("reports FREE launch quota via getWorkspaceDriveUsage and GET /billing/current", async () => {
        const payload = userHelper.setupTestUser1();
        const { accessToken } = await signupVerifyAndSignIn(payload);
        const orgId = await firstOrganizationId(accessToken);

        const usage = await subscriptionService.getWorkspaceDriveUsage(orgId);
        expect(usage.tier).toBe("FREE");
        expect(usage.total).toBe(FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE);
        expect(usage.used).toBe(0);

        const currentRes = await supertest(app)
            .get(`${billingPath}/current`)
            .query({ organizationId: orgId })
            .set("Authorization", `Bearer ${accessToken}`);
        expect(currentRes.status).toBe(200);
        expect(currentRes.body?.data?.tier).toBe("FREE");
        expect(currentRes.body?.data?.drive?.total).toBe(FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE);
        expect(currentRes.body?.data?.limits?.mediaStorageBytesPerWorkspace).toBe(
            FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE
        );
        expect(currentRes.body?.data?.limits?.channelPerWorkspace).toBe(
            planLimitsForTier("FREE").channel_per_workspace
        );
    });

    it("blocks complete-multipart-upload when FREE workspace is at media quota", async () => {
        const storageCap = FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE;

        const payload = userHelper.setupTestUser1();
        const { accessToken } = await signupVerifyAndSignIn(payload);
        const orgId = await firstOrganizationId(accessToken);

        const driveUsageSpy = jest.spyOn(subscriptionService, "getWorkspaceDriveUsage").mockResolvedValue({
            used: storageCap - 512,
            total: storageCap,
            tier: "FREE",
        });
        const completeMultipartSpy = jest
            .spyOn(storageR2Repository, "completeMultipartUpload")
            .mockResolvedValue({ Location: "free-cap-test.png" });

        try {
            const uploadRes = await supertest(app)
                .post(`${mediaPath}/complete-multipart-upload`)
                .set("Authorization", `Bearer ${accessToken}`)
                .send({
                    organizationId: orgId,
                    key: "free-cap-test.png",
                    uploadId: "test-upload-id",
                    parts: [{ ETag: '"etag"', PartNumber: 1 }],
                    file: { name: "over-cap.png", size: 1024 },
                    contentType: "image/png",
                });

            expect(uploadRes.status).toBe(402);
            expect(uploadRes.body?.success).toBe(false);
            expect(uploadRes.body?.error?.section).toBe("media_storage_bytes_per_workspace");
            expect(completeMultipartSpy).not.toHaveBeenCalled();
        } finally {
            driveUsageSpy.mockRestore();
            completeMultipartSpy.mockRestore();
        }
    });

    it("rejects additional bytes via assertMediaStorageAvailable when FREE storage is full", async () => {
        const storageCap = FREE_LAUNCH_MEDIA_STORAGE_BYTES_PER_WORKSPACE;

        const payload = userHelper.setupTestUser1();
        const { accessToken } = await signupVerifyAndSignIn(payload);
        const orgId = await firstOrganizationId(accessToken);

        const driveUsageSpy = jest.spyOn(subscriptionService, "getWorkspaceDriveUsage").mockResolvedValue({
            used: storageCap,
            total: storageCap,
            tier: "FREE",
        });

        try {
            await expect(subscriptionService.assertMediaStorageAvailable(orgId, 1)).rejects.toBeInstanceOf(
                SubscriptionError
            );
        } finally {
            driveUsageSpy.mockRestore();
        }
    });
});