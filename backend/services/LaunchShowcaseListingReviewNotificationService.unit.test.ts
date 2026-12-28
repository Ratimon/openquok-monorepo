/// <reference types="jest" />
import { faker } from "@faker-js/faker";

jest.mock("../config/GlobalConfig", () => ({
    config: {
        server: { frontendDomainUrl: "https://www.example.com" },
        bullmq: { notificationEmail: { transport: "in_process" } },
    },
}));
import type { UserRepository } from "../repositories/UserRepository";
import type { EmailService } from "./EmailService";
import type { NotificationService } from "./NotificationService";
import type { TransactionalNotificationEmailService } from "./TransactionalNotificationEmailService";
import {
    buildListingApprovedNotificationCopy,
    buildListingRejectedNotificationCopy,
    LaunchShowcaseListingReviewNotificationService,
} from "./LaunchShowcaseListingReviewNotificationService";

describe("LaunchShowcaseListingReviewNotificationService", () => {
    const organizationId = faker.string.uuid();
    const submitterUserId = faker.string.uuid();
    const submitterEmail = "maker@example.com";

    let userRepository: jest.Mocked<Pick<UserRepository, "findEmailByPublicUserId">>;
    let notificationService: jest.Mocked<Pick<NotificationService, "inAppNotification">>;
    let emailService: jest.Mocked<Pick<EmailService, "isEnabled" | "sendPlain">>;
    let transactionalNotificationEmail: jest.Mocked<
        Pick<TransactionalNotificationEmailService, "enqueueSendPlainJob">
    >;

    function service(): LaunchShowcaseListingReviewNotificationService {
        return new LaunchShowcaseListingReviewNotificationService(
            userRepository as unknown as UserRepository,
            notificationService as unknown as NotificationService,
            emailService as unknown as EmailService,
            transactionalNotificationEmail as unknown as TransactionalNotificationEmailService
        );
    }

    beforeEach(() => {
        userRepository = {
            findEmailByPublicUserId: jest.fn().mockResolvedValue(submitterEmail),
        };
        notificationService = {
            inAppNotification: jest.fn().mockResolvedValue(undefined),
        };
        emailService = {
            isEnabled: true,
            sendPlain: jest.fn().mockResolvedValue(undefined),
        };
        transactionalNotificationEmail = {
            enqueueSendPlainJob: jest.fn().mockResolvedValue(undefined),
        };
    });

    describe("copy builders", () => {
        it("buildListingApprovedNotificationCopy includes live product path", () => {
            const copy = buildListingApprovedNotificationCopy({
                productName: "Acme",
                entrySlug: "acme",
            });
            expect(copy.subject).toContain("Acme");
            expect(copy.link).toBe("/products/acme");
            expect(copy.message).toMatch(/approved/i);
        });

        it("buildListingRejectedNotificationCopy includes reason and resume path", () => {
            const entryId = faker.string.uuid();
            const copy = buildListingRejectedNotificationCopy({
                productName: "Acme",
                entryId,
                rejectionReason: "  Needs clearer screenshots  ",
            });
            expect(copy.subject).toContain("Acme");
            expect(copy.link).toBe(`/account/products?entryId=${encodeURIComponent(entryId)}`);
            expect(copy.message).toContain("Needs clearer screenshots");
        });
    });

    it("notifyApproved sends in-app to org and email to submitter only", async () => {
        await service().notifyApproved({
            organizationId,
            submitterUserId,
            entrySlug: "acme",
            productName: "Acme",
        });

        expect(notificationService.inAppNotification).toHaveBeenCalledWith(
            organizationId,
            expect.stringContaining("Acme"),
            expect.any(String),
            false,
            false,
            "success",
            "/products/acme"
        );
        expect(userRepository.findEmailByPublicUserId).toHaveBeenCalledWith(submitterUserId);
        expect(emailService.sendPlain).toHaveBeenCalledWith(
            expect.objectContaining({ to: submitterEmail })
        );
    });

    it("notifyRejected sends in-app and submitter email with rejection copy", async () => {
        const entryId = faker.string.uuid();
        await service().notifyRejected({
            organizationId,
            submitterUserId,
            entryId,
            entrySlug: "acme",
            productName: "Acme",
            rejectionReason: "Please add a pricing section",
        });

        expect(notificationService.inAppNotification).toHaveBeenCalledWith(
            organizationId,
            expect.stringContaining("Acme"),
            expect.stringContaining("Please add a pricing section"),
            false,
            false,
            "info",
            `/account/products?entryId=${encodeURIComponent(entryId)}`
        );
        expect(emailService.sendPlain).toHaveBeenCalled();
    });

    it("skips email when submitter has no user id", async () => {
        await service().notifyApproved({
            organizationId,
            submitterUserId: null,
            entrySlug: "acme",
            productName: "Acme",
        });

        expect(notificationService.inAppNotification).toHaveBeenCalled();
        expect(userRepository.findEmailByPublicUserId).not.toHaveBeenCalled();
        expect(emailService.sendPlain).not.toHaveBeenCalled();
    });
});