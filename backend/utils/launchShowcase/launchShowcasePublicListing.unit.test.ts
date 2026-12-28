import { buildLaunchShowcasePublicConnectedChannels } from "./launchShowcasePublicListing";

describe("buildLaunchShowcasePublicConnectedChannels", () => {
    it("maps showcase providers to platform and public profile URLs", () => {
        const rows = buildLaunchShowcasePublicConnectedChannels([
            {
                name: "OpenQuok",
                provider_identifier: "x",
                profile: "@openquok",
                internal_id: "123",
            },
            {
                name: "OpenQuok IG",
                provider_identifier: "instagram-business",
                profile: "openquok",
                internal_id: "ig-1",
                picture: "https://cdn.example/avatar.jpg",
            },
        ]);

        expect(rows).toHaveLength(2);
        expect(rows.find((r) => r.identifier === "instagram-business")?.pictureUrl).toBe(
            "https://cdn.example/avatar.jpg"
        );
        const xRow = rows.find((r) => r.identifier === "x");
        expect(xRow?.platform).toBe("x");
        expect(xRow?.profileUrl).toBe("https://x.com/openquok");
        const igRow = rows.find((r) => r.identifier === "instagram-business");
        expect(igRow?.platform).toBe("instagram");
        expect(igRow?.profileUrl).toBe("https://www.instagram.com/openquok/");
    });
});