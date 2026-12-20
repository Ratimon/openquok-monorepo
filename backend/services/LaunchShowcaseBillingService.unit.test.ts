import { LaunchShowcaseBillingService } from "./LaunchShowcaseBillingService";
import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";

function entry(partial: Partial<LaunchShowcaseEntryRow>): LaunchShowcaseEntryRow {
    return {
        id: "entry-1",
        organization_id: "org-1",
        product_profile_id: "profile-1",
        slug: "acme",
        status: "draft",
        launch_sku: "free",
        approved_at: null,
        dofollow_override: null,
        submit_gate_waived: false,
        created_by_user_id: "user-1",
        ...partial,
    };
}

describe("LaunchShowcaseBillingService.resolvePaidLaunchSkuForQueue", () => {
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
            {} as never
        );

        const resolved = await service.resolvePaidLaunchSkuForQueue({
            organizationId: "org-1",
            entry: entry({ launch_sku: "free" }),
            requestedSku: "standard",
        });

        expect(resolved).toBe("standard");
        expect(markConsumed).toHaveBeenCalledWith("org-1");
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
            {} as never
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