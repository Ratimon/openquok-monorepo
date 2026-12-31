/// <reference types="jest" />
import { faker } from "@faker-js/faker";
import type CacheService from "../connections/cache/CacheService";
import { OpsIncidentEmailGate } from "./OpsIncidentEmailGate";
import type { InternalOpsEmailService } from "./InternalOpsEmailService";
import type { OpsClientIncidentPayload } from "../utils/ops/opsClientIncidentFormat";
import { logger } from "../utils/Logger";

jest.mock("../config/GlobalConfig", () => {
    const opsHolder = {
        clientIncidentEmailEnabled: true,
        clientIncidentUserRouteDedupeSec: 900,
        clientIncidentGlobalCapPerMinute: 20,
    };
    const cacheHolder = { provider: "redis" as string };
    return {
        config: {
            ops: opsHolder,
            cache: cacheHolder,
        },
        __opsHolder: opsHolder,
        __cacheHolder: cacheHolder,
    };
});

const opsHolder = (
    jest.requireMock("../config/GlobalConfig") as {
        __opsHolder: {
            clientIncidentEmailEnabled: boolean;
            clientIncidentUserRouteDedupeSec: number;
            clientIncidentGlobalCapPerMinute: number;
        };
    }
).__opsHolder;
const cacheHolder = (
    jest.requireMock("../config/GlobalConfig") as { __cacheHolder: { provider: string } }
).__cacheHolder;

function samplePayload(overrides?: Partial<OpsClientIncidentPayload>): OpsClientIncidentPayload {
    return {
        requestId: faker.string.uuid(),
        method: "GET",
        path: "/api/v1/users/me",
        pathTemplate: "/users/me",
        status: 500,
        errorMessage: "Something failed",
        userEmail: faker.internet.email(),
        authUserId: faker.string.uuid(),
        publicUserId: faker.string.uuid(),
        occurredAtUtc: new Date().toISOString(),
        apiErrorType: "InfraError",
        ...overrides,
    };
}

function createMockCache(): jest.Mocked<Pick<CacheService, "get" | "set">> {
    return {
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue(true),
    };
}

function createMockOpsEmail(): jest.Mocked<Pick<InternalOpsEmailService, "notifyClientIncident">> {
    return {
        notifyClientIncident: jest.fn(),
    };
}

describe("OpsIncidentEmailGate", () => {
    let cache: jest.Mocked<Pick<CacheService, "get" | "set">>;
    let opsEmail: jest.Mocked<Pick<InternalOpsEmailService, "notifyClientIncident">>;

    beforeEach(() => {
        cache = createMockCache();
        opsEmail = createMockOpsEmail();
        opsHolder.clientIncidentEmailEnabled = true;
        opsHolder.clientIncidentGlobalCapPerMinute = 20;
        cacheHolder.provider = "redis";
        jest.spyOn(logger, "info").mockImplementation(() => {});
        jest.spyOn(logger, "warn").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    function gate(): OpsIncidentEmailGate {
        return new OpsIncidentEmailGate(
            opsEmail as unknown as InternalOpsEmailService,
            cache as unknown as CacheService
        );
    }

    it("sends when dedupe layers allow and records L1/L2/L3 keys", async () => {
        const payload = samplePayload();

        await gate().trySend(payload);

        expect(opsEmail.notifyClientIncident).toHaveBeenCalledWith(payload);
        expect(cache.set).toHaveBeenCalledWith(
            `ops:incident:sent:req:${payload.requestId}`,
            1,
            86400
        );
        expect(cache.set).toHaveBeenCalledWith(
            expect.stringMatching(/^ops:incident:sent:ur:/),
            1,
            900
        );
        expect(cache.set).toHaveBeenCalledWith(
            expect.stringMatching(/^ops:incident:count:global:/),
            1,
            60
        );
    });

    it("suppresses when L1 request_id was already sent", async () => {
        const payload = samplePayload();
        cache.get.mockImplementation(async (key: string) => {
            if (key === `ops:incident:sent:req:${payload.requestId}`) return 1;
            return null;
        });

        await gate().trySend(payload);

        expect(opsEmail.notifyClientIncident).not.toHaveBeenCalled();
        expect(logger.info).toHaveBeenCalledWith(
            expect.objectContaining({
                msg: "ops_incident_email_suppressed",
                reason: "request_id",
            })
        );
    });

    it("suppresses when L2 user_route was already sent", async () => {
        const payload = samplePayload();
        const routeSegment = payload.pathTemplate.replace(/\//g, "_").replace(/:/g, "-");
        const l2Key = `ops:incident:sent:ur:${payload.publicUserId}:${routeSegment}`;

        cache.get.mockImplementation(async (key: string) => {
            if (key === l2Key) return 1;
            return null;
        });

        await gate().trySend(payload);

        expect(opsEmail.notifyClientIncident).not.toHaveBeenCalled();
        expect(logger.info).toHaveBeenCalledWith(
            expect.objectContaining({
                msg: "ops_incident_email_suppressed",
                reason: "user_route",
            })
        );
    });

    it("suppresses when L3 global cap is reached", async () => {
        const payload = samplePayload();
        opsHolder.clientIncidentGlobalCapPerMinute = 2;

        cache.get.mockImplementation(async (key: string) => {
            if (key.startsWith("ops:incident:count:global:")) return 2;
            return null;
        });

        await gate().trySend(payload);

        expect(opsEmail.notifyClientIncident).not.toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalledWith(
            expect.objectContaining({
                msg: "ops_incident_email_suppressed",
                reason: "global_cap",
                cap: 2,
            })
        );
    });

    it("skips send when client incident email is disabled", async () => {
        opsHolder.clientIncidentEmailEnabled = false;

        await gate().trySend(samplePayload());

        expect(opsEmail.notifyClientIncident).not.toHaveBeenCalled();
        expect(cache.get).not.toHaveBeenCalled();
    });

    it("stops sending after global cap during a burst of unique requests", async () => {
        opsHolder.clientIncidentGlobalCapPerMinute = 3;
        const store = new Map<string, number>();

        cache.get.mockImplementation(async (key: string) => {
            if (key.startsWith("ops:incident:count:global:")) {
                return store.get(key) ?? 0;
            }
            return null;
        });
        cache.set.mockImplementation(async (key: string, value: unknown) => {
            store.set(key, typeof value === "number" ? value : Number(value));
            return true;
        });

        for (let i = 0; i < 6; i++) {
            await gate().trySend(samplePayload({ requestId: faker.string.uuid() }));
        }

        expect(opsEmail.notifyClientIncident).toHaveBeenCalledTimes(3);
        expect(logger.warn).toHaveBeenCalledWith(
            expect.objectContaining({
                msg: "ops_incident_email_suppressed",
                reason: "global_cap",
            })
        );
    });

    it("dedupes L1 in degraded mode without Redis and skips L2/L3", async () => {
        cacheHolder.provider = "memory";
        const payload = samplePayload();

        await gate().trySend(payload);
        await gate().trySend(payload);

        expect(opsEmail.notifyClientIncident).toHaveBeenCalledTimes(1);
        expect(logger.info).toHaveBeenCalledWith(
            expect.objectContaining({ msg: "ops_incident_dedupe_degraded" })
        );
        expect(logger.info).toHaveBeenCalledWith(
            expect.objectContaining({
                msg: "ops_incident_email_suppressed",
                reason: "request_id",
            })
        );
        expect(cache.get).not.toHaveBeenCalled();
    });

    it("skips L2 when user identity is missing but still applies L3", async () => {
        const payload = samplePayload({
            publicUserId: undefined,
            authUserId: undefined,
        });

        await gate().trySend(payload);

        expect(opsEmail.notifyClientIncident).toHaveBeenCalledTimes(1);
        expect(cache.set).not.toHaveBeenCalledWith(
            expect.stringMatching(/^ops:incident:sent:ur:/),
            expect.anything(),
            expect.anything()
        );
        expect(cache.set).toHaveBeenCalledWith(
            expect.stringMatching(/^ops:incident:count:global:/),
            1,
            60
        );
    });
});