/// <reference types="jest" />
import { faker } from "@faker-js/faker";
import type { LaunchShowcaseRepository } from "../repositories/LaunchShowcaseRepository";
import type { UserRepository } from "../repositories/UserRepository";
import type { NotificationService } from "./NotificationService";
import { LaunchShowcaseProductUpdateNotificationService } from "./LaunchShowcaseProductUpdateNotificationService";

describe("LaunchShowcaseProductUpdateNotificationService", () => {
    const entryId = faker.string.uuid();
    const productProfileId = faker.string.uuid();
    const entrySlug = "acme-widget";
    const publisherUserId = faker.string.uuid();
    const followerUserId = faker.string.uuid();
    const followerOrgId = faker.string.uuid();
    const listingOrgId = faker.string.uuid();

    let launchShowcaseRepository: jest.Mocked<
        Pick<
            LaunchShowcaseRepository,
            | "getProductProfileForEntry"
            | "listFollowerUserIdsForEntry"
            | "listPublicUserBriefs"
        >
    >;
    let userRepository: jest.Mocked<Pick<UserRepository, "getPrimaryOrganizationIdForUser">>;
    let notificationService: jest.Mocked<Pick<NotificationService, "inAppNotification">>;

    function service(): LaunchShowcaseProductUpdateNotificationService {
        return new LaunchShowcaseProductUpdateNotificationService(
            launchShowcaseRepository as unknown as LaunchShowcaseRepository,
            userRepository as unknown as UserRepository,
            notificationService as unknown as NotificationService
        );
    }

    beforeEach(() => {
        launchShowcaseRepository = {
            getProductProfileForEntry: jest.fn().mockResolvedValue({ name: "Acme Widget" }),
            listFollowerUserIdsForEntry: jest.fn().mockResolvedValue([followerUserId, publisherUserId]),
            listPublicUserBriefs: jest.fn().mockResolvedValue([
                { id: faker.string.uuid(), full_name: "Jamie", username: "jamie", avatar_url: null },
            ]),
        };
        userRepository = {
            getPrimaryOrganizationIdForUser: jest.fn().mockResolvedValue(followerOrgId),
        };
        notificationService = {
            inAppNotification: jest.fn().mockResolvedValue(undefined),
        };
    });

    it("fans out new-update notifications to followers (not publisher) without email", async () => {
        await service().notifyFollowersOnNewUpdate({
            entryId,
            productProfileId,
            entrySlug,
            publisherUserId,
        });

        expect(notificationService.inAppNotification).toHaveBeenCalledTimes(1);
        expect(notificationService.inAppNotification).toHaveBeenCalledWith(
            followerOrgId,
            "Acme Widget posted an update",
            "Acme Widget shared a new product update.",
            false,
            false,
            "info",
            "/products/acme-widget#updates"
        );
        expect(userRepository.getPrimaryOrganizationIdForUser).toHaveBeenCalledWith(followerUserId);
        expect(userRepository.getPrimaryOrganizationIdForUser).not.toHaveBeenCalledWith(publisherUserId);
    });

    it("includes the update title in subject and message when provided", async () => {
        await service().notifyFollowersOnNewUpdate({
            entryId,
            productProfileId,
            entrySlug,
            publisherUserId,
            updateTitle: "  Charts v2 shipped  ",
        });

        expect(notificationService.inAppNotification).toHaveBeenCalledWith(
            followerOrgId,
            "Acme Widget posted an update: Charts v2 shipped",
            "Acme Widget shared a new product update.\nCharts v2 shipped",
            false,
            false,
            "info",
            "/products/acme-widget#updates"
        );
    });

    it("notifies the listing workspace on a new top-level comment", async () => {
        const commenterUserId = faker.string.uuid();
        await service().notifyListingOnNewComment({
            organizationId: listingOrgId,
            entrySlug,
            commenterUserId,
        });

        expect(notificationService.inAppNotification).toHaveBeenCalledWith(
            listingOrgId,
            "New comment on a product update",
            "Jamie commented on an update for your listing.",
            false,
            false,
            "info",
            "/products/acme-widget#updates"
        );
    });

    it("notifies the parent comment author on reply at their primary org", async () => {
        const parentAuthorUserId = faker.string.uuid();
        const replyAuthorUserId = faker.string.uuid();
        const parentOrgId = faker.string.uuid();
        userRepository.getPrimaryOrganizationIdForUser.mockResolvedValue(parentOrgId);

        await service().notifyParentAuthorOnReply({
            parentAuthorUserId,
            replyAuthorUserId,
            entrySlug,
        });

        expect(userRepository.getPrimaryOrganizationIdForUser).toHaveBeenCalledWith(parentAuthorUserId);
        expect(notificationService.inAppNotification).toHaveBeenCalledWith(
            parentOrgId,
            "Reply to your comment",
            "Jamie replied to your comment on a product update.",
            false,
            false,
            "info",
            "/products/acme-widget#updates"
        );
    });

    it("skips reply notification when author replies to themselves", async () => {
        const userId = faker.string.uuid();
        await service().notifyParentAuthorOnReply({
            parentAuthorUserId: userId,
            replyAuthorUserId: userId,
            entrySlug,
        });
        expect(notificationService.inAppNotification).not.toHaveBeenCalled();
    });
});