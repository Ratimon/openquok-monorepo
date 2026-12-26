import { faker } from "@faker-js/faker";
import {
    planLimitsForTier,
    pricing,
    SubscriptionSection,
    type SubscriptionTier,
} from "openquok-common";
import { SubscriptionError } from "../../errors/SubscriptionError";
import type { IntegrationLike } from "../../utils/dtos/IntegrationDTO";
import type { IntegrationService } from "../../services/IntegrationService";
import type { OrganizationRepository } from "../../repositories/OrganizationRepository";
import type { PostsRepository } from "../../repositories/PostsRepository";
import type { RbacRepository } from "../../repositories/RbacRepository";
import type { SubscriptionService } from "../../services/SubscriptionService";
import type { DirectorySeoRepository } from "../../repositories/DirectorySeoRepository";
import type { OrganizationSubscriptionRow } from "../../repositories/SubscriptionRepository";
import type { LaunchShowcaseRepository } from "../../repositories/LaunchShowcaseRepository";
import type { SubscriptionRepository } from "../../repositories/SubscriptionRepository";
import { computePostsBillingMonthStart } from "./postsBilling";
import { SubscriptionGuardService } from "./SubscriptionGuardService";

jest.mock("../../config/GlobalConfig", () => ({
    config: {
        stripe: { publishableKey: "pk_test_123" },
        server: { frontendDomainUrl: "https://app.example.com/" },
    },
}));

const authUserId = faker.string.uuid();
const userId = faker.string.uuid();
const organizationId = faker.string.uuid();
const ownedOrgId = faker.string.uuid();
const invitedOrgId = faker.string.uuid();

function soloSubscription(orgId: string): OrganizationSubscriptionRow {
    const now = faker.date.past().toISOString();
    return {
        id: faker.string.uuid(),
        organization_id: orgId,
        subscription_tier: "SOLO",
        period: "MONTHLY",
        identifier: faker.string.alphanumeric(12),
        cancel_at: null,
        channels_per_workspace: pricing.SOLO.channel_per_workspace,
        is_lifetime: false,
        current_period_start: null,
        current_period_end: null,
        created_at: now,
        updated_at: now,
        deleted_at: null,
    };
}

function mockRbacRepository(isPlatformAdmin = false): RbacRepository {
    return {
        isPlatformAdmin: jest.fn().mockResolvedValue(isPlatformAdmin),
    } as unknown as RbacRepository;
}

function mockLaunchShowcaseRepository(
    tryConsumeCredits: jest.Mock = jest.fn().mockResolvedValue(false)
): LaunchShowcaseRepository {
    return {
        tryConsumeCredits,
    } as unknown as LaunchShowcaseRepository;
}

function mockSubscriptionRepositoryForGuard(isTrialing = false): SubscriptionRepository {
    return {
        getOrganizationBilling: jest.fn().mockResolvedValue({ is_trialing: isTrialing }),
    } as unknown as SubscriptionRepository;
}

function createGuardHarness(params: {
    ownedCount?: number;
    invitedCount?: number;
    ownedTier?: keyof typeof pricing;
    workspaceTier?: SubscriptionTier;
    billingEnabled?: boolean;
    postsCount?: number;
    competitorCount?: number;
    isPlatformAdmin?: boolean;
    tryConsumeCredits?: jest.Mock;
    isTrialing?: boolean;
}): SubscriptionGuardService {
    const ownedCount = params.ownedCount ?? 0;
    const invitedCount = params.invitedCount ?? 0;
    const ownedTier = params.ownedTier ?? "SOLO";
    const workspaceTier = params.workspaceTier ?? "FREE";
    const ownedSub = soloSubscription(ownedOrgId);

    const subscriptionService = {
        billingEnabled: jest.fn().mockReturnValue(params.billingEnabled ?? true),
        getOwnedAccountSubscription: jest.fn().mockResolvedValue(ownedSub),
        resolveOwnedWorkspaceCap: jest.fn().mockImplementation(() => {
            return planLimitsForTier(ownedTier).workspaces;
        }),
        getEffectiveSubscription: jest.fn().mockImplementation(async (orgId: string) => {
            if (orgId === ownedOrgId) return ownedSub;
            return null;
        }),
        resolveTier: jest.fn().mockImplementation((sub: OrganizationSubscriptionRow | null) => {
            if (sub?.subscription_tier) return sub.subscription_tier;
            return "FREE";
        }),
        resolveOrganizationPlanTier: jest.fn().mockResolvedValue(workspaceTier),
        getWorkspaceDriveUsage: jest.fn(),
    } as unknown as SubscriptionService;

    const organizations = [
        ...Array.from({ length: ownedCount }, () => ({ id: ownedOrgId })),
        ...Array.from({ length: invitedCount }, () => ({ id: invitedOrgId })),
    ];
    const memberships = [
        ...Array.from({ length: ownedCount }, () => ({
            organizationId: ownedOrgId,
            role: "owner",
            disabled: false,
        })),
        ...Array.from({ length: invitedCount }, () => ({
            organizationId: invitedOrgId,
            role: "user",
            disabled: false,
        })),
    ];

    const organizationRepository = {
        findUserIdByAuthId: jest.fn().mockResolvedValue({ userId, error: null }),
        findOrganizationsByUserId: jest.fn().mockResolvedValue({
            organizations,
            memberships,
            error: null,
        }),
        findOrganizationById: jest.fn().mockResolvedValue({
            organization: { created_at: new Date("2026-01-01T00:00:00.000Z").toISOString() },
            error: null,
        }),
        getMemberCounts: jest.fn(),
        countPendingInvitesByOrganization: jest.fn(),
    } as unknown as OrganizationRepository;

    const postsRepository = {
        countPostsFromDay: jest.fn().mockResolvedValue(params.postsCount ?? 0),
    } as unknown as PostsRepository;

    const directorySeoRepository = {
        countCompetitorsForOrganization: jest
            .fn()
            .mockResolvedValue(params.competitorCount ?? 0),
    } as unknown as DirectorySeoRepository;

    const tryConsumeCredits =
        params.tryConsumeCredits ?? jest.fn().mockResolvedValue(false);

    const guard = new SubscriptionGuardService(
        subscriptionService,
        {} as IntegrationService,
        organizationRepository,
        postsRepository,
        mockRbacRepository(params.isPlatformAdmin ?? false),
        directorySeoRepository,
        mockLaunchShowcaseRepository(tryConsumeCredits),
        mockSubscriptionRepositoryForGuard(params.isTrialing ?? false)
    );

    jest.spyOn(guard, "getTierAndLimits").mockImplementation(async (orgId: string) => {
        const tier =
            orgId === ownedOrgId ? ownedTier : orgId === organizationId ? workspaceTier : "FREE";
        return {
            tier,
            limits: planLimitsForTier(tier),
            subscription: orgId === ownedOrgId ? soloSubscription(ownedOrgId) : null,
        };
    });

    return guard;
}

describe("computePostsBillingMonthStart", () => {
    it("uses current_period_start for MONTHLY subscriptions", () => {
        const start = new Date("2026-05-01T12:34:56.000Z");
        const got = computePostsBillingMonthStart({
            subscription: {
                id: "sub",
                organization_id: "org",
                subscription_tier: "SOLO",
                period: "MONTHLY",
                identifier: null,
                cancel_at: null,
                channels_per_workspace: 15,
                is_lifetime: false,
                current_period_start: start.toISOString(),
                current_period_end: new Date("2026-06-01T12:34:56.000Z").toISOString(),
                created_at: new Date("2026-01-01T00:00:00.000Z").toISOString(),
                updated_at: new Date("2026-01-01T00:00:00.000Z").toISOString(),
                deleted_at: null,
            },
            organizationCreatedAt: new Date("2026-01-01T00:00:00.000Z").toISOString(),
            now: new Date("2026-05-26T00:00:00.000Z"),
        });
        expect(got.toISOString()).toBe(start.toISOString());
    });

    it("anchors YEARLY monthly windows to current_period_start (rolling months)", () => {
        const anchor = new Date("2026-01-10T08:00:00.000Z");
        const got = computePostsBillingMonthStart({
            subscription: {
                id: "sub",
                organization_id: "org",
                subscription_tier: "SOLO",
                period: "YEARLY",
                identifier: null,
                cancel_at: null,
                channels_per_workspace: 15,
                is_lifetime: false,
                current_period_start: anchor.toISOString(),
                current_period_end: new Date("2027-01-10T08:00:00.000Z").toISOString(),
                created_at: new Date("2025-01-01T00:00:00.000Z").toISOString(),
                updated_at: new Date("2025-01-01T00:00:00.000Z").toISOString(),
                deleted_at: null,
            },
            organizationCreatedAt: new Date("2026-01-01T00:00:00.000Z").toISOString(),
            now: new Date("2026-03-09T00:00:00.000Z"),
        });
        expect(got.toISOString()).toBe(new Date("2026-02-10T08:00:00.000Z").toISOString());
    });

    it("advances YEARLY monthly window after crossing a month boundary", () => {
        const anchor = new Date("2026-01-10T08:00:00.000Z");
        const baseSubscription = {
            id: "sub",
            organization_id: "org",
            subscription_tier: "SOLO" as const,
            period: "YEARLY" as const,
            identifier: null,
            cancel_at: null,
            channels_per_workspace: 15,
            is_lifetime: false,
            current_period_start: anchor.toISOString(),
            current_period_end: new Date("2027-01-10T08:00:00.000Z").toISOString(),
            created_at: new Date("2025-01-01T00:00:00.000Z").toISOString(),
            updated_at: new Date("2025-01-01T00:00:00.000Z").toISOString(),
            deleted_at: null,
        };

        const before = computePostsBillingMonthStart({
            subscription: baseSubscription,
            organizationCreatedAt: new Date("2026-01-01T00:00:00.000Z").toISOString(),
            now: new Date("2026-02-10T07:59:59.000Z"),
        });
        expect(before.toISOString()).toBe(anchor.toISOString());

        const after = computePostsBillingMonthStart({
            subscription: baseSubscription,
            organizationCreatedAt: new Date("2026-01-01T00:00:00.000Z").toISOString(),
            now: new Date("2026-02-10T08:00:00.000Z"),
        });
        expect(after.toISOString()).toBe(new Date("2026-02-10T08:00:00.000Z").toISOString());
    });
});

describe("SubscriptionGuardService WORKSPACES", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("blocks when owned workspace count reaches the owned-plan cap", async () => {
        const guard = createGuardHarness({ ownedCount: 1, invitedCount: 3 });
        await expect(
            guard.assert(SubscriptionSection.WORKSPACES, { scope: "account", authUserId })
        ).rejects.toMatchObject({
            section: SubscriptionSection.WORKSPACES,
        });
    });

    it("allows create when invited memberships exceed cap but owned workspaces do not", async () => {
        const guard = createGuardHarness({
            ownedCount: 1,
            invitedCount: 5,
            ownedTier: "TEAM",
        });
        await expect(
            guard.assert(SubscriptionSection.WORKSPACES, { scope: "account", authUserId })
        ).resolves.toBeUndefined();
    });

    it("throws SubscriptionError with workspaces section when at cap", async () => {
        const guard = createGuardHarness({ ownedCount: 1 });
        await expect(
            guard.assert(SubscriptionSection.WORKSPACES, { scope: "account", authUserId })
        ).rejects.toBeInstanceOf(SubscriptionError);
    });

    it("blocks when user has no owned subscription and already owns the free-account cap", async () => {
        const subscriptionService = {
            billingEnabled: jest.fn().mockReturnValue(true),
            getOwnedAccountSubscription: jest.fn().mockResolvedValue(null),
            resolveOwnedWorkspaceCap: jest.fn().mockReturnValue(1),
        } as unknown as SubscriptionService;

        const organizations = [{ id: faker.string.uuid() }, { id: faker.string.uuid() }];
        const memberships = organizations.map((org) => ({
            organizationId: org.id,
            role: "owner",
            disabled: false,
        }));

        const organizationRepository = {
            findUserIdByAuthId: jest.fn().mockResolvedValue({ userId, error: null }),
            findOrganizationsByUserId: jest.fn().mockResolvedValue({
                organizations,
                memberships,
                error: null,
            }),
        } as unknown as OrganizationRepository;

        const guard = new SubscriptionGuardService(
            subscriptionService,
            {} as IntegrationService,
            organizationRepository,
            {} as PostsRepository,
            mockRbacRepository(false),
            {
                countCompetitorsForOrganization: jest.fn().mockResolvedValue(0),
            } as unknown as DirectorySeoRepository,
            mockLaunchShowcaseRepository(),
            mockSubscriptionRepositoryForGuard()
        );

        await expect(
            guard.assert(SubscriptionSection.WORKSPACES, { scope: "account", authUserId })
        ).rejects.toMatchObject({
            section: SubscriptionSection.WORKSPACES,
        });
    });
});

describe("SubscriptionGuardService POSTS_PER_MONTH", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("allows zero rows to add without counting", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE" });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 0,
            })
        ).resolves.toBeUndefined();
    });

    it("blocks scheduling when FREE posts_per_month cap is 0", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE" });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.POSTS_PER_MONTH,
        });
    });

    it("allows scheduling on FREE when token owner is platform admin", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE", isPlatformAdmin: true });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                publicUserId: userId,
                delta: 1,
            })
        ).resolves.toBeUndefined();
    });

    it("still blocks scheduling on FREE when publicUserId is a normal (non-admin) user", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE", isPlatformAdmin: false });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                publicUserId: userId,
                delta: 1,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.POSTS_PER_MONTH,
        });
    });

    it("allows a post when under the SOLO monthly cap", async () => {
        const guard = createGuardHarness({ workspaceTier: "SOLO", postsCount: 0 });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).resolves.toBeUndefined();
    });

    it("blocks when usage plus delta would exceed the SOLO cap with no credits", async () => {
        const cap = pricing.SOLO.posts_per_month;
        const tryConsumeCredits = jest.fn().mockResolvedValue(false);
        const guard = createGuardHarness({
            workspaceTier: "SOLO",
            postsCount: cap,
            tryConsumeCredits,
        });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.POSTS_PER_MONTH,
        });
        expect(tryConsumeCredits).toHaveBeenCalledWith(organizationId, 1);
    });

    it("consumes one launch credit and allows when SOLO is at monthly cap", async () => {
        const cap = pricing.SOLO.posts_per_month;
        const tryConsumeCredits = jest.fn().mockResolvedValue(true);
        const guard = createGuardHarness({
            workspaceTier: "SOLO",
            postsCount: cap,
            tryConsumeCredits,
        });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).toHaveBeenCalledWith(organizationId, 1);
    });

    it("consumes only the overflow credits when partial delta fits in plan cap", async () => {
        const cap = pricing.SOLO.posts_per_month;
        const tryConsumeCredits = jest.fn().mockResolvedValue(true);
        const guard = createGuardHarness({
            workspaceTier: "SOLO",
            postsCount: cap - 1,
            tryConsumeCredits,
        });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 3,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).toHaveBeenCalledWith(organizationId, 2);
    });

    it("allows FREE scheduling when launch credits cover the full delta", async () => {
        const tryConsumeCredits = jest.fn().mockResolvedValue(true);
        const guard = createGuardHarness({
            workspaceTier: "FREE",
            tryConsumeCredits,
        });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).toHaveBeenCalledWith(organizationId, 1);
    });

    it("does not consume credits on unlimited posts tier", async () => {
        const tryConsumeCredits = jest.fn();
        const guard = createGuardHarness({
            workspaceTier: "TEAM",
            postsCount: 99_999,
            tryConsumeCredits,
        });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 100,
            })
        ).resolves.toBeUndefined();
        expect(tryConsumeCredits).not.toHaveBeenCalled();
    });

    it("blocks trial workspaces at cap without consuming launch credits", async () => {
        const cap = pricing.SOLO.posts_per_month;
        const tryConsumeCredits = jest.fn();
        const guard = createGuardHarness({
            workspaceTier: "SOLO",
            postsCount: cap,
            isTrialing: true,
            tryConsumeCredits,
        });
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.POSTS_PER_MONTH,
        });
        expect(tryConsumeCredits).not.toHaveBeenCalled();
    });
});

describe("SubscriptionGuardService boolean and role gates", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("blocks PUBLIC_API on FREE tier", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE" });
        await expect(
            guard.assert(SubscriptionSection.PUBLIC_API, {
                scope: "workspace",
                organizationId,
                workspaceRole: "owner",
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.PUBLIC_API,
        });
    });

    it("allows CHANNEL_PER_WORKSPACE on FREE when auth user is platform admin", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE", isPlatformAdmin: true });
        await expect(
            guard.assert(SubscriptionSection.CHANNEL_PER_WORKSPACE, {
                scope: "workspaceWithReconnect",
                organizationId,
                authUserId,
                reconnectInternalId: "new-channel",
            })
        ).resolves.toBeUndefined();
    });

    it("resolveBillingPresentation maps platform admin to TEAM catalog", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE", isPlatformAdmin: true });
        const freeLimits = planLimitsForTier("FREE");
        await expect(
            guard.resolveBillingPresentation(authUserId, "FREE", freeLimits)
        ).resolves.toEqual({
            tier: "TEAM",
            limits: planLimitsForTier("TEAM"),
            billingBypass: true,
        });
    });

    it("allows PUBLIC_API on FREE when token owner is platform admin", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE", isPlatformAdmin: true });
        await expect(
            guard.assert(SubscriptionSection.PUBLIC_API, {
                scope: "workspace",
                organizationId,
                publicUserId: userId,
            })
        ).resolves.toBeUndefined();
    });

    it("still blocks PUBLIC_API on FREE when publicUserId is a normal (non-admin) user", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE", isPlatformAdmin: false });
        await expect(
            guard.assert(SubscriptionSection.PUBLIC_API, {
                scope: "workspace",
                organizationId,
                publicUserId: userId,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.PUBLIC_API,
        });
    });

    it("allows PUBLIC_API on SOLO tier", async () => {
        const guard = createGuardHarness({ workspaceTier: "SOLO" });
        await expect(
            guard.assert(SubscriptionSection.PUBLIC_API, {
                scope: "workspace",
                organizationId,
                workspaceRole: "owner",
            })
        ).resolves.toBeUndefined();
    });

    it("blocks ADMIN when workspace role is not admin or owner", async () => {
        const guard = createGuardHarness({ workspaceTier: "SOLO" });
        await expect(
            guard.assert(SubscriptionSection.ADMIN, {
                scope: "workspace",
                organizationId,
                workspaceRole: "user",
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.ADMIN,
        });
    });

    it("skips enforcement when billing is disabled", async () => {
        const guard = createGuardHarness({
            ownedCount: 5,
            workspaceTier: "FREE",
            billingEnabled: false,
        });
        await expect(
            guard.assert(SubscriptionSection.PUBLIC_API, {
                scope: "workspace",
                organizationId,
                workspaceRole: "owner",
            })
        ).resolves.toBeUndefined();
        await expect(
            guard.assert(SubscriptionSection.WORKSPACES, { scope: "account", authUserId })
        ).resolves.toBeUndefined();
        await expect(
            guard.assert(SubscriptionSection.POSTS_PER_MONTH, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).resolves.toBeUndefined();
    });
});

function channelRow(disabled: boolean): IntegrationLike {
    return {
        id: faker.string.uuid(),
        organization_id: organizationId,
        internal_id: faker.string.alphanumeric(8),
        name: "Channel",
        picture: null,
        provider_identifier: "threads",
        type: "social",
        token: "tok",
        disabled,
        token_expiration: null,
        refresh_token: null,
        profile: null,
        deleted_at: null,
        in_between_steps: false,
        refresh_needed: false,
        posting_times: "[]",
        custom_instance_details: null,
        additional_settings: "[]",
        customer_id: null,
        customer_name: null,
        root_internal_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
    };
}

function createEnableChannelGuardHarness(params: {
    workspaceTier?: SubscriptionTier;
    billingEnabled?: boolean;
    isPlatformAdmin?: boolean;
    channels?: IntegrationLike[];
}): SubscriptionGuardService {
    const workspaceTier = params.workspaceTier ?? "SOLO";
    const subscriptionService = {
        billingEnabled: jest.fn().mockReturnValue(params.billingEnabled ?? true),
        getEffectiveSubscription: jest.fn().mockResolvedValue(null),
        resolveTier: jest.fn().mockReturnValue(workspaceTier),
        getOwnedAccountSubscription: jest.fn(),
        resolveOwnedWorkspaceCap: jest.fn(),
        resolveOrganizationPlanTier: jest.fn(),
        getWorkspaceDriveUsage: jest.fn(),
    } as unknown as SubscriptionService;

    const integrationService = {
        listByOrganization: jest.fn().mockResolvedValue(params.channels ?? []),
    } as unknown as IntegrationService;

    const organizationRepository = {
        findUserIdByAuthId: jest.fn().mockResolvedValue({ userId, error: null }),
    } as unknown as OrganizationRepository;

    const guard = new SubscriptionGuardService(
        subscriptionService,
        integrationService,
        organizationRepository,
        {} as PostsRepository,
        mockRbacRepository(params.isPlatformAdmin ?? false),
        {
            countCompetitorsForOrganization: jest.fn().mockResolvedValue(0),
        } as unknown as DirectorySeoRepository,
        mockLaunchShowcaseRepository(),
        mockSubscriptionRepositoryForGuard()
    );

    jest.spyOn(guard, "getTierAndLimits").mockResolvedValue({
        tier: workspaceTier,
        limits: planLimitsForTier(workspaceTier),
        subscription: null,
    });

    return guard;
}

describe("SubscriptionGuardService assertEnableSocialChannel", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("allows enable when active count is below the cap", async () => {
        const cap = pricing.SOLO.channel_per_workspace;
        const channels = [
            ...Array.from({ length: cap - 1 }, () => channelRow(false)),
            channelRow(true),
        ];
        const guard = createEnableChannelGuardHarness({ workspaceTier: "SOLO", channels });
        await expect(
            guard.assertEnableSocialChannel(organizationId, authUserId)
        ).resolves.toBeUndefined();
    });

    it("blocks enable when active count is at the cap", async () => {
        const cap = pricing.SOLO.channel_per_workspace;
        const channels = [
            ...Array.from({ length: cap }, () => channelRow(false)),
            channelRow(true),
        ];
        const guard = createEnableChannelGuardHarness({ workspaceTier: "SOLO", channels });
        await expect(
            guard.assertEnableSocialChannel(organizationId, authUserId)
        ).rejects.toMatchObject({
            section: SubscriptionSection.CHANNEL_PER_WORKSPACE,
        });
    });

    it("skips enforcement when billing is disabled", async () => {
        const cap = pricing.SOLO.channel_per_workspace;
        const channels = Array.from({ length: cap + 2 }, () => channelRow(false));
        const guard = createEnableChannelGuardHarness({
            workspaceTier: "SOLO",
            billingEnabled: false,
            channels,
        });
        await expect(
            guard.assertEnableSocialChannel(organizationId, authUserId)
        ).resolves.toBeUndefined();
    });

    it("allows enable at cap when auth user is platform admin", async () => {
        const cap = pricing.SOLO.channel_per_workspace;
        const channels = Array.from({ length: cap }, () => channelRow(false));
        const guard = createEnableChannelGuardHarness({
            workspaceTier: "SOLO",
            isPlatformAdmin: true,
            channels,
        });
        await expect(
            guard.assertEnableSocialChannel(organizationId, authUserId)
        ).resolves.toBeUndefined();
    });
});

describe("directory SEO plan limits", () => {
    it("blocks another competitor when SOLO workspace is at cap", async () => {
        const cap = pricing.SOLO.directory_seo_competitors_per_workspace;
        const guard = createGuardHarness({ workspaceTier: "SOLO", competitorCount: cap });
        await expect(
            guard.assert(SubscriptionSection.DIRECTORY_SEO_COMPETITORS_PER_WORKSPACE, {
                scope: "workspaceWithDelta",
                organizationId,
                delta: 1,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.DIRECTORY_SEO_COMPETITORS_PER_WORKSPACE,
        });
    });

    it("blocks directory SEO on FREE tier", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE" });
        await expect(
            guard.assert(SubscriptionSection.DIRECTORY_SEO_ENABLED, {
                scope: "workspace",
                organizationId,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.DIRECTORY_SEO_ENABLED,
        });
    });
});

describe("directory launch plan limits", () => {
    it("blocks directory launch on FREE tier", async () => {
        const guard = createGuardHarness({ workspaceTier: "FREE" });
        await expect(
            guard.assert(SubscriptionSection.DIRECTORY_LAUNCH_ENABLED, {
                scope: "workspace",
                organizationId,
            })
        ).rejects.toMatchObject({
            section: SubscriptionSection.DIRECTORY_LAUNCH_ENABLED,
        });
    });

    it("allows directory launch on SOLO tier", async () => {
        const guard = createGuardHarness({ workspaceTier: "SOLO" });
        await expect(
            guard.assert(SubscriptionSection.DIRECTORY_LAUNCH_ENABLED, {
                scope: "workspace",
                organizationId,
                workspaceRole: "owner",
            })
        ).resolves.toBeUndefined();
    });
});
