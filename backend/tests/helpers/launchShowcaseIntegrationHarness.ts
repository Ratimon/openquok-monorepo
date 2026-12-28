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

    async upsertWorkspaceEntry(
        accessToken: string,
        organizationId: string,
        body: {
            productProfileId: string;
            slug: string;
            launchSku?: "free" | "standard" | "premium";
            integrationIds?: string[];
            postUrls?: string[];
        }
    ): Promise<supertest.Response> {
        return supertest(app)
            .put(`${launchShowcaseIntegrationPaths.launchShowcase}/entries`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                integrationIds: [],
                postUrls: [],
                ...body,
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
        status: "approved" | "rejected",
        rejectionReason?: string
    ): Promise<supertest.Response> {
        const body: { status: string; rejectionReason?: string } = { status };
        if (rejectionReason !== undefined) {
            body.rejectionReason = rejectionReason;
        }
        return supertest(app)
            .patch(`${launchShowcaseIntegrationPaths.launchShowcase}/admin/entries/${entryId}/review`)
            .set("Authorization", `Bearer ${platformAdminToken}`)
            .send(body);
    }

    productReviewsPath(slug: string): string {
        return `${launchShowcaseIntegrationPaths.launchShowcase}/products/${slug}/reviews`;
    }

    listProductReviews(slug: string, accessToken?: string): Promise<supertest.Response> {
        const req = supertest(app).get(this.productReviewsPath(slug));
        if (accessToken) {
            req.set("Authorization", `Bearer ${accessToken}`);
        }
        return req;
    }

    upsertProductReview(
        accessToken: string,
        slug: string,
        body: { rating: number; body?: string | null }
    ): Promise<supertest.Response> {
        return supertest(app)
            .put(this.productReviewsPath(slug))
            .set("Authorization", `Bearer ${accessToken}`)
            .send(body);
    }

    replyToProductReview(
        accessToken: string,
        reviewId: string,
        body: string
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(
                `${launchShowcaseIntegrationPaths.launchShowcase}/product-reviews/${reviewId}/reply`
            )
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ body });
    }

    reportProductReview(
        accessToken: string,
        reviewId: string,
        reason?: string | null
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(
                `${launchShowcaseIntegrationPaths.launchShowcase}/product-reviews/${reviewId}/report`
            )
            .set("Authorization", `Bearer ${accessToken}`)
            .send(reason != null ? { reason } : {});
    }

    async countProductReviewsForAuthor(entryId: string, authorUserId: string): Promise<number> {
        const { count, error } = await this.adminSupabase
            .from("launch_showcase_product_reviews")
            .select("id", { count: "exact", head: true })
            .eq("entry_id", entryId)
            .eq("author_user_id", authorUserId);
        if (error) {
            throw new Error(`countProductReviewsForAuthor failed: ${error.message}`);
        }
        return count ?? 0;
    }

    getEmailSendCallCount(): number {
        return this.emailSendSpy?.mock.calls.length ?? 0;
    }

    followEntry(accessToken: string, entryId: string): Promise<supertest.Response> {
        return supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/entries/${entryId}/follow`)
            .set("Authorization", `Bearer ${accessToken}`);
    }

    productUpdatesPath(slug: string): string {
        return `${launchShowcaseIntegrationPaths.launchShowcase}/products/${slug}/updates`;
    }

    listProductUpdates(slug: string, accessToken?: string): Promise<supertest.Response> {
        const req = supertest(app).get(this.productUpdatesPath(slug));
        if (accessToken) {
            req.set("Authorization", `Bearer ${accessToken}`);
        }
        return req;
    }

    createProductUpdate(
        accessToken: string,
        organizationId: string,
        entryId: string,
        body: { body: string; title?: string; captureMetricsSnapshot?: boolean }
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/entries/${entryId}/updates`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`)
            .send(body);
    }

    deleteProductUpdate(accessToken: string, updateId: string): Promise<supertest.Response> {
        return supertest(app)
            .delete(`${launchShowcaseIntegrationPaths.launchShowcase}/product-updates/${updateId}`)
            .set("Authorization", `Bearer ${accessToken}`);
    }

    likeProductUpdate(accessToken: string, updateId: string): Promise<supertest.Response> {
        return supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/product-updates/${updateId}/like`)
            .set("Authorization", `Bearer ${accessToken}`);
    }

    unlikeProductUpdate(accessToken: string, updateId: string): Promise<supertest.Response> {
        return supertest(app)
            .delete(`${launchShowcaseIntegrationPaths.launchShowcase}/product-updates/${updateId}/like`)
            .set("Authorization", `Bearer ${accessToken}`);
    }

    createProductUpdateComment(
        accessToken: string,
        updateId: string,
        body: string
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(`${launchShowcaseIntegrationPaths.launchShowcase}/product-updates/${updateId}/comments`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ body });
    }

    replyToProductUpdateComment(
        accessToken: string,
        commentId: string,
        body: string
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(
                `${launchShowcaseIntegrationPaths.launchShowcase}/product-update-comments/${commentId}/replies`
            )
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ body });
    }

    deleteProductUpdateComment(accessToken: string, commentId: string): Promise<supertest.Response> {
        return supertest(app)
            .delete(
                `${launchShowcaseIntegrationPaths.launchShowcase}/product-update-comments/${commentId}`
            )
            .set("Authorization", `Bearer ${accessToken}`);
    }

    likeProductUpdateComment(accessToken: string, commentId: string): Promise<supertest.Response> {
        return supertest(app)
            .post(
                `${launchShowcaseIntegrationPaths.launchShowcase}/product-update-comments/${commentId}/like`
            )
            .set("Authorization", `Bearer ${accessToken}`);
    }

    unlikeProductUpdateComment(accessToken: string, commentId: string): Promise<supertest.Response> {
        return supertest(app)
            .delete(
                `${launchShowcaseIntegrationPaths.launchShowcase}/product-update-comments/${commentId}/like`
            )
            .set("Authorization", `Bearer ${accessToken}`);
    }

    async waitForOrgNotification(
        organizationId: string,
        match: { link?: string; contentSubstring?: string },
        timeoutMs = 15_000
    ): Promise<{ id: string; content: string; link: string | null }> {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            const { data, error } = await this.adminSupabase
                .from("notifications")
                .select("id, content, link")
                .eq("organization_id", organizationId)
                .is("deleted_at", null)
                .order("created_at", { ascending: false })
                .limit(30);
            if (error) {
                throw new Error(`waitForOrgNotification query failed: ${error.message}`);
            }
            const row = (data ?? []).find((n) => {
                const content = String(n.content ?? "");
                const link = (n.link as string | null) ?? null;
                if (match.link != null && link !== match.link) return false;
                if (match.contentSubstring != null && !content.includes(match.contentSubstring)) {
                    return false;
                }
                return true;
            });
            if (row) {
                return {
                    id: row.id as string,
                    content: row.content as string,
                    link: (row.link as string | null) ?? null,
                };
            }
            await new Promise((resolve) => setTimeout(resolve, 250));
        }
        throw new Error(
            `Timed out waiting for notification in org ${organizationId} (${JSON.stringify(match)})`
        );
    }

    async cleanup(): Promise<void> {
        await this.showcaseHelper.cleanup();
        await cleanupIntegrationTestUsers(this.userHelper);
    }
}