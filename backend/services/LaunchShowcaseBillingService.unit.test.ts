import {
    FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE,
    LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE,
    LAUNCH_CHECKOUT_REQUIRED_ERROR_CODE,
    LaunchShowcaseBillingService,
} from "./LaunchShowcaseBillingService";
import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";

function entry(partial: Partial<LaunchShowcaseEntryRow>): LaunchShowcaseEntryRow {
    return {
        id: "entry-1",
        organization_id: "org-1",
        product_profile_id: "profile-1",
        slug: "acme",
        status: "draft",
        launch_sku: "free",
        target_launch_sku: "free",
        approved_at: null,
        review_queued_at: null,
        dofollow_override: null,
        submit_gate_waived: false,
        created_by_user_id: "user-1",
        ...partial,
    };
}

function subscriptionRepoNotTrialing(subscriptionTier: "SOLO" | null = null) {
    return {
        getOrganizationBilling: jest.fn().mockResolvedValue({ is_trialing: false }),
        getSubscriptionByOrganizationId: jest
            .fn()
            .mockResolvedValue(
                subscriptionTier ? { subscription_tier: subscriptionTier, deleted_at: null } : null
            ),
    } as never;
}

describe("LaunchShowcaseBillingService.resolveLaunchSkuForWorkspaceUpsert", () => {
    const service = new LaunchShowcaseBillingService({} as never, {} as never);

    it("allows free for new listings", () => {
        expect(service.resolveLaunchSkuForWorkspaceUpsert({ requestedSku: "free" })).toBe("free");
    });

    it("keeps entitled tier free when target is paid on a new listing", () => {
        expect(service.resolveLaunchSkuForWorkspaceUpsert({ requestedSku: "standard" })).toBe("free");
        expect(service.resolveLaunchSkuForWorkspaceUpsert({ requestedSku: "premium" })).toBe("free");
    });

    it("preserves paid SKU when client repeats checkout-applied tier", () => {
        expect(
            service.resolveLaunchSkuForWorkspaceUpsert({
                requestedSku: "premium",
                existingLaunchSku: "premium",
            })
        ).toBe("premium");
    });

    it("preserves paid SKU when client sends free on edit", () => {
        expect(
            service.resolveLaunchSkuForWorkspaceUpsert({
                requestedSku: "free",
                existingLaunchSku: "standard",
            })
        ).toBe("standard");
    });
});

describe("LaunchShowcaseBillingService.assertCanUseFreeLaunchSku", () => {
    it("allows when no free launch slot is consumed", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                countFreeLaunchEntriesForOrganization: jest.fn().mockResolvedValue(0),
            } as never,
            subscriptionRepoNotTrialing()
        );

        await expect(
            service.assertCanUseFreeLaunchSku({ organizationId: "org-1" })
        ).resolves.toBeUndefined();
    });

    it("allows re-upsert on the entry that already holds the free slot", async () => {
        const countFree = jest.fn().mockResolvedValue(1);
        const service = new LaunchShowcaseBillingService(
            {
                countFreeLaunchEntriesForOrganization: countFree,
            } as never,
            {} as never
        );

        await expect(
            service.assertCanUseFreeLaunchSku({
                organizationId: "org-1",
                entry: entry({ id: "entry-queued", status: "queued", launch_sku: "free" }),
            })
        ).resolves.toBeUndefined();
        expect(countFree).not.toHaveBeenCalled();
    });

    it("allows a new free listing after a rejected free launch", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                countFreeLaunchEntriesForOrganization: jest.fn().mockResolvedValue(0),
            } as never,
            subscriptionRepoNotTrialing()
        );

        await expect(
            service.assertCanUseFreeLaunchSku({
                organizationId: "org-1",
                entry: entry({ id: "entry-rejected", status: "rejected", launch_sku: "free" }),
            })
        ).resolves.toBeUndefined();
    });

    it("blocks a second free profile when a slot is already consumed", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                countFreeLaunchEntriesForOrganization: jest.fn().mockResolvedValue(1),
                findEntryById: jest.fn(),
            } as never,
            {} as never
        );

        await expect(
            service.assertCanUseFreeLaunchSku({
                organizationId: "org-1",
                entryId: "entry-draft-2",
                entry: entry({
                    id: "entry-draft-2",
                    status: "draft",
                    launch_sku: "free",
                    product_profile_id: "profile-2",
                }),
            })
        ).rejects.toMatchObject({
            statusCode: 402,
            metadata: { errorCode: "FREE_LAUNCH_LIMIT_REACHED" },
        });
    });

    it("allows free launch slot while the workspace subscription is trialing", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                countFreeLaunchEntriesForOrganization: jest.fn().mockResolvedValue(0),
            } as never,
            {
                getOrganizationBilling: jest.fn().mockResolvedValue({ is_trialing: true }),
            } as never
        );

        await expect(
            service.assertCanUseFreeLaunchSku({
                organizationId: "org-1",
                entry: entry({ status: "draft", launch_sku: "free" }),
            })
        ).resolves.toBeUndefined();
    });
});

describe("LaunchShowcaseBillingService.assertLaunchShowcaseCheckoutProductAllowed", () => {
    it("allows launch_standard checkout during scheduler trial", async () => {
        const assertLaunchBenefitsAllowedForOrganization = jest.fn();
        const service = new LaunchShowcaseBillingService(
            {} as never,
            {
                getOrganizationBilling: jest.fn().mockResolvedValue({ is_trialing: true }),
            } as never
        );
        jest.spyOn(service, "assertLaunchBenefitsAllowedForOrganization").mockImplementation(
            assertLaunchBenefitsAllowedForOrganization
        );

        await expect(
            service.assertLaunchShowcaseCheckoutProductAllowed("org-1", "launch_standard")
        ).resolves.toBeUndefined();
        expect(assertLaunchBenefitsAllowedForOrganization).not.toHaveBeenCalled();
    });

    it("blocks credit checkout during scheduler trial", async () => {
        const service = new LaunchShowcaseBillingService(
            {} as never,
            {
                getOrganizationBilling: jest.fn().mockResolvedValue({ is_trialing: true }),
            } as never
        );

        await expect(
            service.assertLaunchShowcaseCheckoutProductAllowed("org-1", "credit_1")
        ).rejects.toMatchObject({
            statusCode: 402,
            metadata: { errorCode: LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE },
        });
    });
});

describe("LaunchShowcaseBillingService.requireCreditForNewShowcasePost", () => {
    it("blocks standard when weekly cap reached and no credits", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                organizationHasApprovedEntry: jest.fn().mockResolvedValue(true),
                countPostGroupsCreatedSince: jest.fn().mockResolvedValue(10),
                tryConsumeCredits: jest.fn().mockResolvedValue(false),
            } as never,
            subscriptionRepoNotTrialing()
        );

        await expect(
            service.requireCreditForNewShowcasePost({
                organizationId: "org-1",
                entry: entry({ launch_sku: "standard" }),
                source: "native",
                createsNewGroup: true,
            })
        ).rejects.toMatchObject({
            statusCode: 402,
            metadata: { errorCode: FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE },
        });
    });

    it("skips weekly cap when workspace has a paid subscription", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                organizationHasApprovedEntry: jest.fn().mockResolvedValue(true),
                countPostGroupsCreatedSince: jest.fn().mockResolvedValue(100),
            } as never,
            subscriptionRepoNotTrialing("SOLO")
        );

        await expect(
            service.requireCreditForNewShowcasePost({
                organizationId: "org-1",
                entry: entry({ launch_sku: "free" }),
                source: "native",
                createsNewGroup: true,
            })
        ).resolves.toBeUndefined();
    });

    it("blocks free when weekly cap reached and no credits", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                organizationHasApprovedEntry: jest.fn().mockResolvedValue(true),
                countPostGroupsCreatedSince: jest.fn().mockResolvedValue(5),
                tryConsumeCredits: jest.fn().mockResolvedValue(false),
            } as never,
            subscriptionRepoNotTrialing()
        );

        await expect(
            service.requireCreditForNewShowcasePost({
                organizationId: "org-1",
                entry: entry({ launch_sku: "free" }),
                source: "native",
                createsNewGroup: true,
            })
        ).rejects.toMatchObject({
            statusCode: 402,
            metadata: { errorCode: FREE_WEEKLY_LAUNCH_LIMIT_REACHED_ERROR_CODE },
        });
    });

    it("consumes credit when free weekly cap is exceeded", async () => {
        const tryConsumeCredits = jest.fn().mockResolvedValue(true);
        const service = new LaunchShowcaseBillingService(
            {
                organizationHasApprovedEntry: jest.fn().mockResolvedValue(true),
                countPostGroupsCreatedSince: jest.fn().mockResolvedValue(5),
                tryConsumeCredits,
            } as never,
            subscriptionRepoNotTrialing()
        );

        await expect(
            service.requireCreditForNewShowcasePost({
                organizationId: "org-1",
                entry: entry({ launch_sku: "free" }),
                source: "native",
                createsNewGroup: true,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).toHaveBeenCalledWith("org-1", 1);
    });

    it("skips credit for scheduler publish onto an existing chart row when subscribed", async () => {
        const tryConsumeCredits = jest.fn();
        const service = new LaunchShowcaseBillingService(
            {
                organizationHasApprovedEntry: jest.fn().mockResolvedValue(true),
                tryConsumeCredits,
            } as never,
            subscriptionRepoNotTrialing("SOLO")
        );

        await expect(
            service.requireCreditForNewShowcasePost({
                organizationId: "org-1",
                entry: entry({ launch_sku: "standard" }),
                source: "openquok",
                createsNewGroup: false,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).not.toHaveBeenCalled();
    });

    it("consumes credit for scheduler publish onto an existing chart row without a paid subscription", async () => {
        const tryConsumeCredits = jest.fn().mockResolvedValue(true);
        const service = new LaunchShowcaseBillingService(
            {
                organizationHasApprovedEntry: jest.fn().mockResolvedValue(true),
                tryConsumeCredits,
            } as never,
            subscriptionRepoNotTrialing()
        );

        await expect(
            service.requireCreditForNewShowcasePost({
                organizationId: "org-1",
                entry: entry({ launch_sku: "standard" }),
                source: "openquok",
                createsNewGroup: false,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).toHaveBeenCalledWith("org-1", 1);
    });

    it("skips credit for new post group on Solo when weekly cap is unlimited", async () => {
        const tryConsumeCredits = jest.fn();
        const service = new LaunchShowcaseBillingService(
            {
                organizationHasApprovedEntry: jest.fn().mockResolvedValue(true),
                countPostGroupsCreatedSince: jest.fn().mockResolvedValue(50),
                tryConsumeCredits,
            } as never,
            subscriptionRepoNotTrialing("SOLO")
        );

        await expect(
            service.requireCreditForNewShowcasePost({
                organizationId: "org-1",
                entry: entry({ launch_sku: "free" }),
                source: "native",
                createsNewGroup: true,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).not.toHaveBeenCalled();
    });
});

describe("LaunchShowcaseBillingService.planNewPostGroup", () => {
    it("lists new groups on the public chart", async () => {
        const service = new LaunchShowcaseBillingService({} as never, {} as never);
        const plan = await service.planNewPostGroup({
            organizationId: "org-1",
            entry: entry({ launch_sku: "free" }),
        });
        expect(plan).toEqual({ onChart: true });
    });
});

describe("LaunchShowcaseBillingService.applyLaunchShowcaseCheckoutProduct", () => {
    it("updates launch SKU only for standard checkout", async () => {
        const updateEntryLaunchSku = jest.fn().mockResolvedValue(entry({ launch_sku: "standard" }));
        const findEntryById = jest.fn().mockResolvedValue(entry({ launch_sku: "free" }));
        const service = new LaunchShowcaseBillingService(
            {
                findEntryById,
                updateEntryLaunchSku,
            } as never,
            subscriptionRepoNotTrialing()
        );

        await service.applyLaunchShowcaseCheckoutProduct({
            organizationId: "org-1",
            product: "launch_standard",
            entryId: "entry-1",
        });

        expect(updateEntryLaunchSku).toHaveBeenCalledWith({
            entryId: "entry-1",
            organizationId: "org-1",
            launchSku: "standard",
        });
        expect(findEntryById).toHaveBeenCalledTimes(2);
    });

    it("skips update when checkout is already fulfilled", async () => {
        const updateEntryLaunchSku = jest.fn();
        const findEntryById = jest.fn().mockResolvedValue(entry({ launch_sku: "standard" }));
        const service = new LaunchShowcaseBillingService(
            {
                findEntryById,
                updateEntryLaunchSku,
            } as never,
            subscriptionRepoNotTrialing()
        );

        await service.applyLaunchShowcaseCheckoutProduct({
            organizationId: "org-1",
            product: "launch_standard",
            entryId: "entry-1",
        });

        expect(updateEntryLaunchSku).not.toHaveBeenCalled();
        expect(findEntryById).toHaveBeenCalledTimes(1);
    });
});

describe("LaunchShowcaseBillingService.resolvePaidLaunchSkuForQueue", () => {
    it("runs the free launch limit check when queueing free", async () => {
        const countFree = jest.fn().mockResolvedValue(0);
        const service = new LaunchShowcaseBillingService(
            {
                countFreeLaunchEntriesForOrganization: countFree,
            } as never,
            subscriptionRepoNotTrialing()
        );

        const draftEntry = entry({ launch_sku: "free", status: "draft" });
        const resolved = await service.resolvePaidLaunchSkuForQueue({
            organizationId: "org-1",
            entry: draftEntry,
            requestedSku: "free",
        });

        expect(resolved).toBe("free");
        expect(countFree).toHaveBeenCalledWith("org-1");
    });

    it("blocks bundled grant during subscription trial", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                ensureOrganizationEntitlements: jest.fn().mockResolvedValue({
                    bundled_launch_sku: "standard",
                    bundled_launch_grant_consumed: false,
                    credit_balance: 0,
                    extra_slot_expires_at: null,
                }),
            } as never,
            {
                getOrganizationBilling: jest.fn().mockResolvedValue({ is_trialing: true }),
            } as never
        );

        await expect(
            service.resolvePaidLaunchSkuForQueue({
                organizationId: "org-1",
                entry: entry({ launch_sku: "free" }),
                requestedSku: "standard",
            })
        ).rejects.toMatchObject({ statusCode: 402 });
    });

    it("consumes a bundled standard grant when queueing paid SKU", async () => {
        const markConsumed = jest.fn().mockResolvedValue(undefined);
        const service = new LaunchShowcaseBillingService(
            {
                ensureOrganizationEntitlements: jest.fn().mockResolvedValue({
                    bundled_launch_sku: "standard",
                    bundled_launch_grant_consumed: false,
                    credit_balance: 0,
                    extra_slot_expires_at: null,
                }),
                markBundledLaunchGrantConsumed: markConsumed,
            } as never,
            {
                getOrganizationBilling: jest.fn().mockResolvedValue({ is_trialing: false }),
            } as never
        );

        const resolved = await service.resolvePaidLaunchSkuForQueue({
            organizationId: "org-1",
            entry: entry({ launch_sku: "free" }),
            requestedSku: "standard",
        });

        expect(resolved).toBe("standard");
        expect(markConsumed).toHaveBeenCalledWith("org-1");
    });

    it("allows queue when entry already holds paid SKU from checkout", async () => {
        const service = new LaunchShowcaseBillingService({} as never, {} as never);

        const resolved = await service.resolvePaidLaunchSkuForQueue({
            organizationId: "org-1",
            entry: entry({ launch_sku: "standard" }),
            requestedSku: "standard",
        });

        expect(resolved).toBe("standard");
    });

    it("rejects paid queue when neither purchase nor bundled grant is available", async () => {
        const service = new LaunchShowcaseBillingService(
            {
                ensureOrganizationEntitlements: jest.fn().mockResolvedValue({
                    bundled_launch_sku: null,
                    bundled_launch_grant_consumed: false,
                    credit_balance: 0,
                    extra_slot_expires_at: null,
                }),
            } as never,
            subscriptionRepoNotTrialing()
        );

        await expect(
            service.resolvePaidLaunchSkuForQueue({
                organizationId: "org-1",
                entry: entry({ launch_sku: "free" }),
                requestedSku: "premium",
            })
        ).rejects.toMatchObject({ statusCode: 402 });
    });
});