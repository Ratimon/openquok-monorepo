import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { UserRepository } from "../repositories/UserRepository";
import type { NotificationService } from "./NotificationService";
import { logger } from "../utils/Logger";

function productUpdatesPath(slug: string): string {
    return `/products/${slug}#updates`;
}

function displayNameFromBrief(fullName: string | null, username: string | null): string {
    const name = fullName?.trim();
    if (name) return name;
    const handle = username?.trim();
    if (handle) return handle;
    return "Someone";
}

const PRODUCT_UPDATE_TITLE_IN_NOTIFICATION_MAX = 200;

function trimUpdateTitleForNotification(title: string | null | undefined): string | null {
    const trimmed = title?.trim() ?? "";
    if (!trimmed) return null;
    if (trimmed.length <= PRODUCT_UPDATE_TITLE_IN_NOTIFICATION_MAX) return trimmed;
    return `${trimmed.slice(0, PRODUCT_UPDATE_TITLE_IN_NOTIFICATION_MAX - 1)}…`;
}

function buildFollowerNewUpdateNotificationCopy(
    productName: string,
    updateTitle: string | null | undefined
): { subject: string; message: string } {
    const title = trimUpdateTitleForNotification(updateTitle);
    if (title) {
        return {
            subject: `${productName} posted an update: ${title}`,
            message: `${productName} shared a new product update.\n${title}`,
        };
    }
    return {
        subject: `${productName} posted an update`,
        message: `${productName} shared a new product update.`,
    };
}

export class LaunchShowcaseProductUpdateNotificationService {
    constructor(
        private readonly launchShowcaseRepository: LaunchShowcaseRepository,
        private readonly userRepository: UserRepository,
        private readonly notificationService: NotificationService
    ) {}

    async notifyFollowersOnNewUpdate(params: {
        entryId: string;
        productProfileId: string;
        entrySlug: string;
        publisherUserId: string;
        updateTitle?: string | null;
    }): Promise<void> {
        const [profile, followerUserIds] = await Promise.all([
            this.launchShowcaseRepository.getProductProfileForEntry(params.productProfileId),
            this.launchShowcaseRepository.listFollowerUserIdsForEntry(params.entryId),
        ]);
        const productName = profile?.name?.trim() || params.entrySlug;
        const { subject, message } = buildFollowerNewUpdateNotificationCopy(
            productName,
            params.updateTitle
        );
        const link = productUpdatesPath(params.entrySlug);

        const recipients = followerUserIds.filter((id) => id !== params.publisherUserId);
        await this.fanOutToPrimaryOrgs(recipients, subject, message, link);
    }

    async notifyListingOnNewComment(params: {
        organizationId: string;
        entrySlug: string;
        commenterUserId: string;
    }): Promise<void> {
        const [brief] = await this.launchShowcaseRepository.listPublicUserBriefs([params.commenterUserId]);
        const commenterName = displayNameFromBrief(brief?.full_name ?? null, brief?.username ?? null);
        const subject = "New comment on a product update";
        const message = `${commenterName} commented on an update for your listing.`;
        const link = productUpdatesPath(params.entrySlug);

        await this.deliverBestEffort(params.organizationId, subject, message, link);
    }

    async notifyParentAuthorOnReply(params: {
        parentAuthorUserId: string;
        replyAuthorUserId: string;
        entrySlug: string;
    }): Promise<void> {
        if (params.parentAuthorUserId === params.replyAuthorUserId) {
            return;
        }

        const orgId = await this.userRepository.getPrimaryOrganizationIdForUser(params.parentAuthorUserId);
        if (!orgId) {
            logger.warn({
                msg: "[LaunchShowcaseProductUpdateNotification] Skipping reply notify — no primary org",
                userId: params.parentAuthorUserId,
            });
            return;
        }

        const [brief] = await this.launchShowcaseRepository.listPublicUserBriefs([params.replyAuthorUserId]);
        const replyAuthorName = displayNameFromBrief(brief?.full_name ?? null, brief?.username ?? null);
        const subject = "Reply to your comment";
        const message = `${replyAuthorName} replied to your comment on a product update.`;
        const link = productUpdatesPath(params.entrySlug);

        await this.deliverBestEffort(orgId, subject, message, link);
    }

    private async fanOutToPrimaryOrgs(
        userIds: string[],
        subject: string,
        message: string,
        link: string
    ): Promise<void> {
        for (const userId of userIds) {
            try {
                const orgId = await this.userRepository.getPrimaryOrganizationIdForUser(userId);
                if (!orgId) {
                    logger.warn({
                        msg: "[LaunchShowcaseProductUpdateNotification] Skipping follower notify — no primary org",
                        userId,
                    });
                    continue;
                }
                await this.deliverBestEffort(orgId, subject, message, link);
            } catch (err) {
                logger.warn({
                    msg: "[LaunchShowcaseProductUpdateNotification] Follower notify failed",
                    userId,
                    error: err instanceof Error ? err.message : String(err),
                });
            }
        }
    }

    private async deliverBestEffort(
        organizationId: string,
        subject: string,
        message: string,
        link: string
    ): Promise<void> {
        try {
            await this.notificationService.inAppNotification(
                organizationId,
                subject,
                message,
                false,
                false,
                "info",
                link
            );
        } catch (err) {
            logger.warn({
                msg: "[LaunchShowcaseProductUpdateNotification] In-app notify failed",
                organizationId,
                subject,
                error: err instanceof Error ? err.message : String(err),
            });
        }
    }
}