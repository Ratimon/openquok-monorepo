import {
    FREE_WEEKLY_NEW_POST_GROUP_LIMIT,
    concurrentListingCapForSku,
    resolveConcurrentListingCap,
} from "./launchShowcaseSlots";

describe("launchShowcaseSlots", () => {
    it("maps launch SKU to concurrent chart caps", () => {
        expect(concurrentListingCapForSku("free")).toBe(5);
        expect(concurrentListingCapForSku("standard")).toBe(10);
        expect(concurrentListingCapForSku("premium")).toBe(20);
    });

    it("adds one slot while extra_slot_expires_at is in the future", () => {
        const future = new Date(Date.now() + 60_000).toISOString();
        expect(resolveConcurrentListingCap("free", future)).toBe(6);
    });

    it("documents the free weekly new-group cap", () => {
        expect(FREE_WEEKLY_NEW_POST_GROUP_LIMIT).toBe(5);
    });
});