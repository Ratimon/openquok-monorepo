import type { LaunchShowcaseEntryRow } from "../data/types/launchShowcaseTypes";
import { LaunchShowcaseEntriesService } from "./LaunchShowcaseEntriesService";
import {
    generateLaunchShowcaseClaimRawToken,
    hashLaunchShowcaseClaimToken,
} from "../utils/launchShowcase/launchShowcaseAccessTokens";

jest.mock("../config/GlobalConfig", () => ({
    config: {
        auth: { securitySecret: "unit-test-preview-share-secret" },
        server: { frontendDomainUrl: "https://www.example.test" },
    },
}));

const secret = "unit-test-preview-share-secret";

const baseEntry = (overrides: Partial<LaunchShowcaseEntryRow> = {}): LaunchShowcaseEntryRow =>
    ({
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
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        preview_share_enabled: true,
        preview_share_token_hash: null,
        preview_share_rotated_at: null,
        ...overrides,
    }) as LaunchShowcaseEntryRow;

describe("LaunchShowcaseEntriesService preview share", () => {
    let repository: {
        findEntryById: jest.Mock;
        getEntryPreviewShareSettings: jest.Mock;
        findEntryByPreviewShareTokenHashes: jest.Mock;
        setEntryPreviewShareToken: jest.Mock;
        disableEntryPreviewShare: jest.Mock;
        getProductProfileForEntry: jest.Mock;
        listProfileIntegrationIds: jest.Mock;
        listPostGroupsForEntry: jest.Mock;
        listPostsForPostGroups: jest.Mock;
    };

    let service: LaunchShowcaseEntriesService;

    beforeEach(() => {
        repository = {
            findEntryById: jest.fn(),
            getEntryPreviewShareSettings: jest.fn(),
            findEntryByPreviewShareTokenHashes: jest.fn(),
            setEntryPreviewShareToken: jest.fn(),
            disableEntryPreviewShare: jest.fn(),
            getProductProfileForEntry: jest.fn().mockResolvedValue({
                name: "Acme",
                tagline: null,
                description: null,
                website_url: null,
                logo_url: null,
                profile_data: {},
            }),
            listProfileIntegrationIds: jest.fn().mockResolvedValue([]),
            listPostGroupsForEntry: jest.fn().mockResolvedValue([]),
            listPostsForPostGroups: jest.fn().mockResolvedValue([]),
        };
        service = new LaunchShowcaseEntriesService(
            repository as never,
            {} as never,
            {} as never,
            {} as never,
            { listNotesForPostGroups: jest.fn().mockResolvedValue(new Map()) },
            { listPublicSummaryByIds: jest.fn().mockResolvedValue([]) },
            { notifyApproved: jest.fn(), notifyRejected: jest.fn() }
        );
    });

    it("resolves share token to product page with isSharePreview", async () => {
        const raw = generateLaunchShowcaseClaimRawToken();
        const hash = hashLaunchShowcaseClaimToken(raw, secret);
        repository.findEntryByPreviewShareTokenHashes.mockResolvedValue(
            baseEntry({ preview_share_token_hash: hash })
        );

        const page = await service.getPublicProductPageByShareToken(raw);

        expect(page.isSharePreview).toBe(true);
        expect(page.isOwnerPreview).toBe(false);
        expect(page.slug).toBe("acme");
    });

    it("returns 404 for unpublished entries via share token", async () => {
        const raw = generateLaunchShowcaseClaimRawToken();
        repository.findEntryByPreviewShareTokenHashes.mockResolvedValue(
            baseEntry({ status: "unpublished" })
        );

        await expect(service.getPublicProductPageByShareToken(raw)).rejects.toMatchObject({
            statusCode: 404,
        });
    });

    it("GET preview-share status returns path prefix when enabled", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry());
        repository.getEntryPreviewShareSettings.mockResolvedValue({
            preview_share_enabled: true,
            preview_share_token_hash: "abc",
            preview_share_rotated_at: "2026-01-01T00:00:00.000Z",
        });

        const status = await service.getEntryPreviewShareStatus("org-1", "entry-1");

        expect(status).toEqual({ enabled: true, previewPath: "/products/preview" });
    });

    it("rotate returns raw token once and full public URL", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry());
        repository.setEntryPreviewShareToken.mockImplementation(async (_id: string, hash: string) => ({
            preview_share_enabled: true,
            preview_share_token_hash: hash,
            preview_share_rotated_at: "2026-06-01T12:00:00.000Z",
        }));

        const result = await service.createOrRotateEntryPreviewShare("org-1", "entry-1");

        expect(result.enabled).toBe(true);
        expect(result.token.length).toBeGreaterThan(16);
        expect(result.previewPath).toMatch(/^https:\/\/www\.example\.test\/products\/preview\//);
        expect(result.rotatedAt).toBe("2026-06-01T12:00:00.000Z");
    });

    it("disable clears preview share", async () => {
        repository.findEntryById.mockResolvedValue(baseEntry());
        repository.disableEntryPreviewShare.mockResolvedValue({
            preview_share_enabled: false,
            preview_share_token_hash: null,
            preview_share_rotated_at: null,
        });

        const status = await service.disableEntryPreviewShare("org-1", "entry-1");

        expect(status).toEqual({ enabled: false, previewPath: null });
        expect(repository.disableEntryPreviewShare).toHaveBeenCalledWith("entry-1");
    });
});