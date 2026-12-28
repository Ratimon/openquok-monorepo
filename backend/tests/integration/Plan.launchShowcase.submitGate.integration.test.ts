import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import supertest from "supertest";

import { app } from "../../app";
import { config } from "../../config/GlobalConfig";
import { EmailService } from "../../services/EmailService";
import {
    cleanupIntegrationTestUsers,
    signupVerifyAndSignIn as sharedSignupVerifyAndSignIn,
} from "../helpers/integrationAuthTestHelper";
import {
    LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY,
    LaunchShowcaseTestHelper,
} from "../helpers/launchShowcaseTestHelper";
import { UserTestHelper } from "../helpers/userTestHelper";
import { generateRandomVerificationToken } from "../utils/getVerificationTokenStub";

const apiPrefix = (config.api as { prefix?: string })?.prefix ?? "/api/v1";
const authPath = `${apiPrefix}/auth`;
const usersPath = `${apiPrefix}/users`;
const settingsPath = `${apiPrefix}/settings`;
const launchShowcasePath = `${apiPrefix}/launch-showcase`;

const PASSWORD = "Test1234!";

const supabaseUrl = (config.supabase as { supabaseUrl?: string }).supabaseUrl;
const supabaseSecretKey = (config.supabase as { supabaseSecretKey?: string }).supabaseSecretKey;
const describeIfSupabase = supabaseUrl && supabaseSecretKey ? describe : describe.skip;

jest.setTimeout(90_000);

describeIfSupabase("Launch showcase submit gate (integration)", () => {
    const adminSupabase = createClient(supabaseUrl!, supabaseSecretKey!) as SupabaseClient;
    const userHelper = new UserTestHelper();
    const showcaseHelper = new LaunchShowcaseTestHelper(adminSupabase);

    let verificationToken: string;
    let getVerificationTokenSpy: jest.SpyInstance;
    let emailSendSpy: jest.SpyInstance;
    let submitGateSchemaReady = false;

    beforeAll(() => {
        verificationToken = generateRandomVerificationToken();
        getVerificationTokenSpy = jest
            .spyOn(EmailService.prototype, "generateVerificationToken")
            .mockImplementation(() => verificationToken);
        emailSendSpy = jest.spyOn(EmailService.prototype, "send").mockResolvedValue(undefined);
    });

    beforeAll(async () => {
        const { error } = await adminSupabase
            .from("launch_showcase_entries")
            .select("review_queued_at")
            .limit(1);
        submitGateSchemaReady = !error;
        if (error) {
            // eslint-disable-next-line no-console -- integration prerequisite for local developers
            console.warn(
                "[Plan.launchShowcase.submitGate] Skipping: apply latest Supabase migrations " +
                    "(launch_showcase_entries.review_queued_at). From repo root: pnpm backend:db:aggregate-migrations-all " +
                    "then `cd backend && npx supabase db push --local` (or reset local DB)."
            );
        }
    });

    function requireSubmitGateSchema(): void {
        if (!submitGateSchemaReady) {
            throw new Error(
                "launch_showcase_entries.review_queued_at is missing. Run pnpm backend:db:aggregate-migrations-all, " +
                    "then `cd backend && npx supabase db reset --local` (or apply the ADD COLUMN alter on your test DB)."
            );
        }
    }

    beforeEach(() => {
        requireSubmitGateSchema();
    });

    afterAll(async () => {
        await userHelper.cleanAll();
        getVerificationTokenSpy?.mockRestore();
        emailSendSpy?.mockRestore();
    });

    afterEach(async () => {
        await showcaseHelper.cleanup();
        await cleanupIntegrationTestUsers(userHelper);
    });

    async function signupVerifyAndSignIn(): Promise<{ accessToken: string; userId: string }> {
        const payload = userHelper.setupTestUser1();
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
        const userId = meRes.body?.data?.id as string;
        expect(userId).toBeDefined();
        return { accessToken, userId };
    }

    async function firstOrganizationId(accessToken: string): Promise<string> {
        const listRes = await supertest(app).get(settingsPath).set("Authorization", `Bearer ${accessToken}`);
        expect(listRes.status).toBe(200);
        const orgId = listRes.body?.data?.[0]?.id as string;
        expect(orgId).toBeDefined();
        return orgId;
    }

    async function getSubmitGate(
        accessToken: string,
        organizationId: string,
        entryId?: string
    ): Promise<{
        canQueue: boolean;
        noteSatisfied: boolean;
        ratingSatisfied: boolean;
        waived: boolean;
        noteRequiredAfter: string | null;
        gateCreditedForResubmit: boolean;
    }> {
        const query: { organizationId: string; entryId?: string } = { organizationId };
        if (entryId) query.entryId = entryId;
        const res = await supertest(app)
            .get(`${launchShowcasePath}/entries/submit-gate`)
            .query(query)
            .set("Authorization", `Bearer ${accessToken}`);
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        return res.body.data;
    }

    async function postQualifyingNote(
        accessToken: string,
        organizationId: string,
        postGroupId: string
    ): Promise<void> {
        const res = await supertest(app)
            .post(`${launchShowcasePath}/post-groups/${postGroupId}/notes`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                promptKey: "why_working",
                body: LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY,
            });
        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
    }

    async function postQualifyingNoteAs(
        accessToken: string,
        organizationId: string,
        postGroupId: string
    ): Promise<string> {
        const res = await supertest(app)
            .post(`${launchShowcasePath}/post-groups/${postGroupId}/notes`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                promptKey: "why_working",
                body: LAUNCH_SHOWCASE_GATE_QUALIFYING_NOTE_BODY,
            });
        expect(res.status).toBe(201);
        return res.body.data.id as string;
    }

    async function rateNote(
        accessToken: string,
        noteId: string,
        rating: "helpful" | "somewhat_helpful" | "not_helpful" = "helpful"
    ): Promise<void> {
        const res = await supertest(app)
            .post(`${launchShowcasePath}/notes/${noteId}/ratings`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ rating });
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    }

    async function queueEntry(
        accessToken: string,
        organizationId: string,
        entryId: string
    ): Promise<supertest.Response> {
        return supertest(app)
            .post(`${launchShowcasePath}/entries/${entryId}/queue`)
            .query({ organizationId })
            .set("Authorization", `Bearer ${accessToken}`)
            .send({});
    }

    async function platformAdminToken(): Promise<string> {
        const adminUser = await signupVerifyAndSignIn();
        const { error } = await adminSupabase
            .from("users")
            .update({ is_super_admin: true })
            .eq("id", adminUser.userId);
        expect(error).toBeNull();
        return adminUser.accessToken;
    }

    async function rejectQueuedEntry(adminToken: string, entryId: string): Promise<void> {
        const res = await supertest(app)
            .patch(`${launchShowcasePath}/admin/entries/${entryId}/review`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ status: "rejected" });
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    }

    it("returns canQueue false when the submitter has no qualifying outside-org note", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId);
        expect(gate.canQueue).toBe(false);
        expect(gate.noteSatisfied).toBe(false);
        expect(gate.ratingSatisfied).toBe(false);
        expect(gate.waived).toBe(false);
    });

    it("does not open the gate with only a qualifying note on another workspace chart post", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        const outside = await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);

        await postQualifyingNote(submitter.accessToken, submitterOrgId, outside.postGroupId);

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId);
        expect(gate.noteSatisfied).toBe(true);
        expect(gate.ratingSatisfied).toBe(false);
        expect(gate.canQueue).toBe(false);
    });

    it("does not open the gate with only a rating on another workspace community note", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        const outside = await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const noteAuthor = await signupVerifyAndSignIn();
        const noteAuthorOrgId = await firstOrganizationId(noteAuthor.accessToken);
        const noteId = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);

        await rateNote(submitter.accessToken, noteId, "somewhat_helpful");

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId);
        expect(gate.noteSatisfied).toBe(false);
        expect(gate.ratingSatisfied).toBe(true);
        expect(gate.canQueue).toBe(false);
    });

    it("opens the gate when both a qualifying note and rating exist since the last queue", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        const outside = await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const noteAuthor = await signupVerifyAndSignIn();
        const noteAuthorOrgId = await firstOrganizationId(noteAuthor.accessToken);
        const noteId = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);

        await postQualifyingNote(submitter.accessToken, submitterOrgId, outside.postGroupId);
        await rateNote(submitter.accessToken, noteId, "helpful");

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId);
        expect(gate.noteSatisfied).toBe(true);
        expect(gate.ratingSatisfied).toBe(true);
        expect(gate.canQueue).toBe(true);
    });

    it("ignores notes on the submitter own approved listing when no entryId is passed", async () => {
        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const ownApproved = await showcaseHelper.createApprovedChartFixture({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        await postQualifyingNote(submitter.accessToken, submitterOrgId, ownApproved.postGroupId);

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId);
        expect(gate.canQueue).toBe(false);
        expect(gate.noteSatisfied).toBe(false);
        expect(gate.ratingSatisfied).toBe(false);
    });

    it("counts a note on the submitter own draft listing when entryId is passed", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        const outside = await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const ownDraft = await showcaseHelper.createDraftChartFixture({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        await postQualifyingNote(submitter.accessToken, submitterOrgId, ownDraft.postGroupId);

        const noteAuthor = await signupVerifyAndSignIn();
        const noteAuthorOrgId = await firstOrganizationId(noteAuthor.accessToken);
        const noteId = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );
        await rateNote(submitter.accessToken, noteId, "helpful");

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId, ownDraft.entryId);
        expect(gate.noteSatisfied).toBe(true);
        expect(gate.ratingSatisfied).toBe(true);
        expect(gate.canQueue).toBe(true);
    });

    it("ignores ratings on the submitter own approved listing post", async () => {
        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const ownApproved = await showcaseHelper.createApprovedChartFixture({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        const outsider = await signupVerifyAndSignIn();
        const outsiderOrgId = await firstOrganizationId(outsider.accessToken);
        const noteId = await postQualifyingNoteAs(
            outsider.accessToken,
            outsiderOrgId,
            ownApproved.postGroupId
        );

        const rateRes = await supertest(app)
            .post(`${launchShowcasePath}/notes/${noteId}/ratings`)
            .set("Authorization", `Bearer ${submitter.accessToken}`)
            .send({ rating: "helpful" });
        expect(rateRes.status).toBe(400);

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId);
        expect(gate.canQueue).toBe(false);
        expect(gate.ratingSatisfied).toBe(false);
    });

    it("requires a new note after the user queues a listing in the workspace", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        const outside = await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const draftA = await showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });
        const draftB = await showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        const noteAuthor = await signupVerifyAndSignIn();
        const noteAuthorOrgId = await firstOrganizationId(noteAuthor.accessToken);
        const noteId = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );

        await postQualifyingNote(submitter.accessToken, submitterOrgId, outside.postGroupId);
        await rateNote(submitter.accessToken, noteId);
        let gate = await getSubmitGate(submitter.accessToken, submitterOrgId);
        expect(gate.canQueue).toBe(true);

        const queueRes = await queueEntry(submitter.accessToken, submitterOrgId, draftA.entryId);
        expect(queueRes.status).toBe(200);

        gate = await getSubmitGate(submitter.accessToken, submitterOrgId, draftB.entryId);
        expect(gate.canQueue).toBe(false);
        expect(gate.noteRequiredAfter).not.toBeNull();

        const noteId2 = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );
        await postQualifyingNote(submitter.accessToken, submitterOrgId, outside.postGroupId);
        await rateNote(submitter.accessToken, noteId2);

        gate = await getSubmitGate(submitter.accessToken, submitterOrgId, draftB.entryId);
        expect(gate.canQueue).toBe(true);
    });

    it("rejects queue when the submit gate is not satisfied", async () => {
        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const draft = await showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        const res = await queueEntry(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(res.status).toBe(400);
        expect(String(res.body?.message ?? "")).toMatch(/community note|rate someone/i);
    });

    it("requires a fresh note and rating after the user queues a listing", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        const outside = await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const noteAuthor = await signupVerifyAndSignIn();
        const noteAuthorOrgId = await firstOrganizationId(noteAuthor.accessToken);
        const noteId = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const draft = await showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        await postQualifyingNote(submitter.accessToken, submitterOrgId, outside.postGroupId);
        await rateNote(submitter.accessToken, noteId, "helpful");
        let gate = await getSubmitGate(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(gate.canQueue).toBe(true);

        const queueRes = await queueEntry(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(queueRes.status).toBe(200);

        const secondDraft = await showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });
        gate = await getSubmitGate(submitter.accessToken, submitterOrgId, secondDraft.entryId);
        expect(gate.canQueue).toBe(false);

        const noteId2 = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );
        await postQualifyingNote(submitter.accessToken, submitterOrgId, outside.postGroupId);
        await rateNote(submitter.accessToken, noteId2, "not_helpful");
        gate = await getSubmitGate(submitter.accessToken, submitterOrgId, secondDraft.entryId);
        expect(gate.noteSatisfied).toBe(true);
        expect(gate.ratingSatisfied).toBe(true);
        expect(gate.canQueue).toBe(true);
    });

    it("allows queue when submit_gate_waived is set on the draft entry", async () => {
        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const draft = await showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        await showcaseHelper.setSubmitGateWaived(draft.entryId, true);

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(gate.waived).toBe(true);
        expect(gate.canQueue).toBe(true);

        const res = await queueEntry(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(res.status).toBe(200);
        expect(res.body.data?.status).toBe("queued");
    });

    it("credits the gate for resubmit after admin reject without a new community note or rating", async () => {
        const host = await signupVerifyAndSignIn();
        const hostOrgId = await firstOrganizationId(host.accessToken);
        const outside = await showcaseHelper.createApprovedChartFixture({
            organizationId: hostOrgId,
            createdByUserId: host.userId,
        });

        const noteAuthor = await signupVerifyAndSignIn();
        const noteAuthorOrgId = await firstOrganizationId(noteAuthor.accessToken);
        const noteId = await postQualifyingNoteAs(
            noteAuthor.accessToken,
            noteAuthorOrgId,
            outside.postGroupId
        );

        const submitter = await signupVerifyAndSignIn();
        const submitterOrgId = await firstOrganizationId(submitter.accessToken);
        const draft = await showcaseHelper.createDraftEntry({
            organizationId: submitterOrgId,
            createdByUserId: submitter.userId,
        });

        await postQualifyingNote(submitter.accessToken, submitterOrgId, outside.postGroupId);
        await rateNote(submitter.accessToken, noteId, "helpful");

        const queueRes = await queueEntry(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(queueRes.status).toBe(200);

        const adminToken = await platformAdminToken();
        await rejectQueuedEntry(adminToken, draft.entryId);
        expect(await showcaseHelper.getEntryStatus(draft.entryId)).toBe("rejected");

        const gate = await getSubmitGate(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(gate.gateCreditedForResubmit).toBe(true);
        expect(gate.waived).toBe(false);
        expect(gate.noteSatisfied).toBe(true);
        expect(gate.ratingSatisfied).toBe(true);
        expect(gate.canQueue).toBe(true);

        const requeueRes = await queueEntry(submitter.accessToken, submitterOrgId, draft.entryId);
        expect(requeueRes.status).toBe(200);
        expect(requeueRes.body.data?.status).toBe("queued");
    });
});