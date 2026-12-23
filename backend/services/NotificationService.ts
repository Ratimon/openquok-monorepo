import { config } from "../config/GlobalConfig";
import type { NotificationEmailType } from "openquok-common";
import { buildNotificationMessageParagraphWithAutolink } from "../emails/notificationTransactionalEmailHtml";
import { AppError } from "../errors/AppError";
import { OrganizationForbiddenError } from "../errors/OrganizationError";
import { UserNotFoundError } from "../errors/UserError";
import type { NotificationRepository } from "../repositories/NotificationRepository";
import type { OrganizationRepository } from "../repositories/OrganizationRepository";
import type { UserRepository } from "../repositories/UserRepository";
import type { EmailService } from "./EmailService";
import type { TransactionalNotificationEmailService } from "./TransactionalNotificationEmailService";
import { logger } from "../utils/Logger";

export type { NotificationEmailType };

export class NotificationService {
    constructor(
        private readonly notificationRepository: NotificationRepository,
        private readonly userRepository: UserRepository,
        private readonly organizationRepository: OrganizationRepository,
        private readonly emailService: EmailService,
        private readonly transactionalNotificationEmail: TransactionalNotificationEmailService
    ) {}

    private async requireActiveMember(authUserId: string, organizationId: string): Promise<string> {
        const { userId } = await this.organizationRepository.findUserIdByAuthId(authUserId);
        if (!userId) {
            throw new UserNotFoundError(authUserId);
        }
        const { membership } = await this.organizationRepository.findMembership(userId, organizationId);
        if (!membership || membership.disabled) {
            throw new OrganizationForbiddenError("You are not a member of this organization");
        }
        return userId;
    }

    async getMainPageCount(authUserId: string, organizationId: string): Promise<{ total: number }> {
        const userId = await this.requireActiveMember(authUserId, organizationId);
        const last = await this.userRepository.getLastReadNotifications(userId);
        const since = last?.lastReadNotifications ?? "1970-01-01T00:00:00.000Z";
        const total = await this.notificationRepository.countSince(organizationId, since);
        return { total };
    }

    async getNotificationList(authUserId: string, organizationId: string): Promise<{
        lastReadNotifications: string | null;
        notifications: Array<{ created_at: string; content: string }>;
    }> {
        const userId = await this.requireActiveMember(authUserId, organizationId);
        const { previousLastRead } = await this.userRepository.advanceLastReadNotifications(userId);
        const notifications = await this.notificationRepository.listRecentForOrg(organizationId, 10);
        return {
            lastReadNotifications: previousLastRead,
            notifications,
        };
    }

    async getNotificationsPaginated(
        authUserId: string,
        organizationId: string,
        page: number,
        limit = 10
    ) {
        await this.requireActiveMember(authUserId, organizationId);
        const pageSize = Math.min(Math.max(limit, 1), 100);
        const batch = await this.notificationRepository.listPaginated(organizationId, page, pageSize);
        return { ...batch, page, limit: pageSize };
    }

    async deleteNotification(
        authUserId: string,
        organizationId: string,
        notificationId: string
    ): Promise<void> {
        await this.requireActiveMember(authUserId, organizationId);
        const deleted = await this.notificationRepository.softDeleteForOrganization(
            organizationId,
            notificationId
        );
        if (!deleted) {
            throw new AppError("Notification not found", 404);
        }
    }

    /**
     * Programmatic paginated notifications (`GET {api.prefix}/public/notifications`).
     * Mirrors {@link getNotificationsPaginated} but skips the auth-user membership check
     * because the organization is derived from the API key.
     */
    async getNotificationsPaginatedProgrammatic(organizationId: string, page: number) {
        const limit = 100;
        const batch = await this.notificationRepository.listPaginated(organizationId, page, limit);
        return { ...batch, page, limit };
    }

    /**
     * Persist an in-app notification and optionally notify members by email (immediate or digest queue).
     * Digest entries are flushed by the notification-email BullMQ worker on an interval.
     */
    async inAppNotification(
        organizationId: string,
        subject: string,
        message: string,
        sendEmail = false,
        digest = false,
        type: NotificationEmailType = "success",
        link?: string | null
    ): Promise<void> {
        try {
            await this.notificationRepository.createNotification(organizationId, message, link);
        } catch (err) {
            logger.warn({
                msg: "[NotificationService] Failed to persist in-app notification",
                organizationId,
                subject,
                error: err instanceof Error ? err.message : String(err),
            });
            throw err;
        }

        if (!sendEmail || !this.emailService.isEnabled) {
            if (sendEmail && !this.emailService.isEnabled) {
                logger.info({
                    msg: "[NotificationService] Email requested but EMAIL_ENABLED is false; skipping",
                    organizationId,
                    subject,
                    digest,
                    type,
                });
            }
            return;
        }

        const transport =
            (config.bullmq as { notificationEmail?: { transport?: string } }).notificationEmail?.transport ??
            "in_process";

        // Digest mail: append only; the notification-email worker periodically enqueues digest-flush (see
        // `runNotificationDigestFlushOrchestration` / `runHousekeepingBullMqWorker`).
        if (digest) {
            await this.transactionalNotificationEmail.appendDigestEntry(organizationId, {
                subject,
                message,
                type,
            });
            return;
        }

        const inner = buildNotificationMessageParagraphWithAutolink(message);
        try {
            await this.transactionalNotificationEmail.deliverToOrganizationMembers({
                organizationId,
                subject,
                htmlBodyInner: inner,
                type,
                deliver:
                    transport === "bullmq"
                        ? async (to, subj, html) => {
                              await this.transactionalNotificationEmail.enqueueSendPlainJob({
                                  to,
                                  subject: subj,
                                  html,
                              });
                          }
                        : async (to, subj, html) => {
                              await this.emailService.sendPlain({ to, subject: subj, html });
                          },
            });
        } catch {
            /* best-effort: in-app row already exists */
        }
    }
}
