import type { SupabaseClient } from "@supabase/supabase-js";
import supertest from "supertest";

import { app } from "../../app";
import { config } from "../../config/GlobalConfig";
import { EmailService } from "../../services/EmailService";
import {
    cleanupIntegrationTestUsers,
    signupVerifyAndSignIn as sharedSignupVerifyAndSignIn,
} from "./integrationAuthTestHelper";
import {
    LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY,
    LaunchShowcaseTestHelper,
} from "./launchShowcaseTestHelper";
import { UserTestHelper } from "./userTestHelper";
import { generateRandomVerificationToken } from "../utils/getVerificationTokenStub";

const apiPrefix = (config.api as { prefix?: string })?.prefix ?? "/api/v1";

export const launchShowcaseIntegrationPaths = {
    auth: `${apiPrefix}/auth`,
    users: `${apiPrefix}/users`,
    settings: `${apiPrefix}/settings`,
    launchShowcase: `${apiPrefix}/launch-showcase`,
} as const;

export type LaunchShowcaseSignedInUser = {
    accessToken: string;
    userId: string;
};

export class LaunchShowcaseIntegrationHarness {
    readonly userHelper = new UserTestHelper();
    readonly showcaseHelper: LaunchShowcaseTestHelper;

    private verificationToken = "";
    private getVerificationTokenSpy: jest.SpyInstance | undefined;
    private emailSendSpy: jest.SpyInstance | undefined;

    constructor(readonly adminSupabase: SupabaseClient) {
        this.showcaseHelper = new LaunchShowcaseTestHelper(adminSupabase);
    }

    installAuthMocks(): void {
        this.verificationToken = generateRandomVerificationToken();
        this.getVerificationTokenSpy = jest
            .spyOn(EmailService.prototype, "generateVerificationToken")
            .mockImplementation(() => this.verificationToken);
        this.emailSendSpy = jest.spyOn(EmailService.prototype, "send").mockResolvedValue(undefined);
    }

    restoreAuthMocks(): void {
        this.getVerificationTokenSpy?.mockRestore();
        this.emailSendSpy?.mockRestore();
        this.getVerificationTokenSpy = undefined;
        this.emailSendSpy = undefined;
    }

    async signupUser(): Promise<LaunchShowcaseSignedInUser> {
        const payload = this.userHelper.setupTestUser1();
        const { accessToken } = await sharedSignupVerifyAndSignIn(
            app,
            this.userHelper,
            launchShowcaseIntegrationPaths.auth,
            this.verificationToken,
            payload
        );
        const meRes = await supertest(app)
            .get(`${launchShowcaseIntegrationPaths.users}/me`)
            .set("Authorization", `Bearer ${accessToken}`);
        expect(meRes.status).toBe(200);
        const userId = meRes.body?.data?.id as string;
        expect(userId).toBeDefined();
        return { accessToken, userId };
    }

    async firstOrganizationId(accessToken: string): Promise<string> {
        const listRes = await supertest(app)
            .get(launchShowcaseIntegrationPaths.settings)
            .set("Authorization", `Bearer ${accessToken}`);
        expect(listRes.status).toBe(200);
        const orgId = listRes.body?.data?.[0]?.id as string;
        expect(orgId).toBeDefined();
        return orgId;
    }

    async promotePlatformAdmin(publicUserId: string): Promise<void> {
        const { error } = await this.adminSupabase
            .from("users")
            .update({ is_super_admin: true })
            .eq("id", publicUserId);
        if (error) {
            throw new Error(`promotePlatformAdmin failed: ${error.message}`);
        }
    }

    async postQualifyingNote(
        accessToken: string,
        organizationId: string,
        postGroupId: string,
        overrides?: {
            body?: string;
            authorProductProfileId?: string | null;
            promptKey?: string;
        }
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/post-groups/${postGroupId}/notes`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                promptKey: overrides?.promptKey ?? "why_working",
                body: overrides?.body ?? LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY,
                ...(overrides?.authorProductProfileId !== undefined
                    ? { authorProductProfileId: overrides.authorProductProfileId }
                    : {}),
            });
    }

    async queueEntry(
        accessToken: string,
        organizationId: string,
        entryId: string,
        launchSku?: "free" | "standard" | "premium"
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/entries/${entryId}/queue`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`)
            .send(launchSku ? { launchSku } : {});
    }

    async getEntitlements(
        accessToken: string,
        organizationId: string
    ): Promise<{
        bundledLaunchSku: string | null;
        bundledLaunchGrantConsumed: boolean;
        creditBalance: number;
    }> {
        const res = await supertest(app)
            .get(`${launchShowcaseIntegrationPaths.launchShowcase}/entitlements`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`);
        expect(res.status).toBe(200);
        const data = res.body.data;
        return {
            bundledLaunchSku: data.bundledLaunchSku ?? null,
            bundledLaunchGrantConsumed: Boolean(data.bundledLaunchGrantConsumed),
            creditBalance: Number(data.creditBalance ?? 0),
        };
    }

    async reviewEntry(
        platformAdminToken: string,
        entryId: string,
        status: "approved" | "rejected"
    ): Promise<supertest.Response> {
        return supertest(app)
            .patch(`${launchShowcaseIntegrationPaths.launchShowcase}/admin/entries/${entryId}/review`)
            .set("Authorization", `Bearer ${platformAdminToken}`)
            .send({ status });
    }

    async cleanup(): Promise<void> {
        await this.showcaseHelper.cleanup();
        await cleanupIntegrationTestUsers(this.userHelper);
    }
}