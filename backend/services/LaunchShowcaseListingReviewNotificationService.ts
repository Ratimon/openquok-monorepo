import { config } from "../config/GlobalConfig";
import type { NotificationEmailType } from "openquok-common";
import {
    buildNotificationEmailDocument,
    buildNotificationMessageParagraphWithAutolink,
} from "../emails/notificationTransactionalEmailHtml";
import type { UserRepository } from "../repositories/UserRepository";
import type { EmailService } from "./EmailService";
import type { NotificationService } from "./NotificationService";
import type { TransactionalNotificationEmailService } from "./TransactionalNotificationEmailService";
import { logger } from "../utils/Logger";

function frontendOrigin(): string {
    return (config.server as { frontendDomainUrl?: string })?.frontendDomainUrl ?? "";
}

function productLivePath(slug: string): string {
    return `/products/${slug}`;
}

function rejectResumePath(entryId: string): string {
    return `/account/products?entryId=${encodeURIComponent(entryId)}`;
}

function absoluteUrl(path: string): string {
    const base = frontendOrigin().replace(/\/$/, "");
    if (!base) return path;
    return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildListingApprovedNotificationCopy(params: {
    productName: string;
    entrySlug: string;
}): { subject: string; message: string; link: string } {
    const link = productLivePath(params.entrySlug);
    const liveUrl = absoluteUrl(link);
    return {
        subject: `${params.productName} is live on Launchpad`,
        message: `Your product listing "${params.productName}" was approved and is live.\n${liveUrl}`,
        link,
    };
}

export function buildListingRejectedNotificationCopy(params: {
    productName: string;
    entryId: string;
    rejectionReason: string;
}): { subject: string; message: string; link: string } {
    const link = rejectResumePath(params.entryId);
    const resumeUrl = absoluteUrl(link);
    const reason = params.rejectionReason.trim();
    return {
        subject: `Update needed for ${params.productName}`,
        message: `Your product listing "${params.productName}" was not approved.\n\nReason:\n${reason}\n\nReview feedback and resubmit:\n${resumeUrl}`,
        link,
    };
}

export class LaunchShowcaseListingReviewNotificationService {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly notificationService: NotificationService,
        private readonly emailService: EmailService,
        private readonly transactionalNotificationEmail: TransactionalNotificationEmailService
    ) {}

    async notifyApproved(params: {
        organizationId: string;
        submitterUserId: string | null;
        entrySlug: string;
        productName: string;
    }): Promise<void> {
        const { subject, message, link } = buildListingApprovedNotificationCopy({
            productName: params.productName,
            entrySlug: params.entrySlug,
        });
        await this.deliver(params.organizationId, params.submitterUserId, subject, message, link, "success");
    }

    async notifyRejected(params: {
        organizationId: string;
        submitterUserId: string | null;
        entryId: string;
        entrySlug: string;
        productName: string;
        rejectionReason: string;
    }): Promise<void> {
        const { subject, message, link } = buildListingRejectedNotificationCopy({
            productName: params.productName,
            entryId: params.entryId,
            rejectionReason: params.rejectionReason,
        });
        await this.deliver(params.organizationId, params.submitterUserId, subject, message, link, "info");
    }

    private async deliver(
        organizationId: string,
        submitterUserId: string | null,
        subject: string,
        message: string,
        link: string,
        emailType: NotificationEmailType
    ): Promise<void> {
        try {
            await this.notificationService.inAppNotification(
                organizationId,
                subject,
                message,
                false,
                false,
                emailType,
                link
            );
        } catch (err) {
            logger.warn({
                msg: "[LaunchShowcaseListingReviewNotification] In-app notify failed",
                organizationId,
                subject,
                error: err instanceof Error ? err.message : String(err),
            });
        }

        if (!submitterUserId) {
            logger.warn({
                msg: "[LaunchShowcaseListingReviewNotification] Skipping submitter email — no created_by user",
                organizationId,
                subject,
            });
            return;
        }

        let to: string | null;
        try {
            to = await this.userRepository.findEmailByPublicUserId(submitterUserId);
        } catch (err) {
            logger.warn({
                msg: "[LaunchShowcaseListingReviewNotification] Failed to resolve submitter email",
                submitterUserId,
                error: err instanceof Error ? err.message : String(err),
            });
            return;
        }

        if (!to) {
            logger.warn({
                msg: "[LaunchShowcaseListingReviewNotification] Skipping submitter email — no address",
                submitterUserId,
            });
            return;
        }

        await this.sendSubmitterEmailBestEffort(to, subject, message, emailType);
    }

    private async sendSubmitterEmailBestEffort(
        to: string,
        subject: string,
        message: string,
        _emailType: NotificationEmailType
    ): Promise<void> {
        if (!this.emailService.isEnabled) {
            logger.info({
                msg: "[LaunchShowcaseListingReviewNotification] Email disabled; skipping submitter mail",
                subject,
            });
            return;
        }

        const html = buildNotificationEmailDocument(buildNotificationMessageParagraphWithAutolink(message));
        const transport =
            (config.bullmq as { notificationEmail?: { transport?: string } }).notificationEmail
                ?.transport ?? "in_process";

        try {
            if (transport === "bullmq") {
                await this.transactionalNotificationEmail.enqueueSendPlainJob({ to, subject, html });
            } else {
                await this.emailService.sendPlain({ to, subject, html });
            }
        } catch (err) {
            logger.warn({
                msg: "[LaunchShowcaseListingReviewNotification] Submitter email failed",
                subject,
                error: err instanceof Error ? err.message : String(err),
            });
        }
    }
}