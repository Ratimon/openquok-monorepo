import { config } from "../config/GlobalConfig";
import type CacheService from "../connections/cache/CacheService";
import { logger } from "../utils/Logger";
import type { OpsClientIncidentPayload } from "../utils/ops/opsClientIncidentFormat";
import type { InternalOpsEmailService } from "./InternalOpsEmailService";

const L1_REQUEST_TTL_SEC = 24 * 60 * 60;
const L3_BUCKET_TTL_SEC = 60;

const degradedRequestIdSent = new Map<string, number>();

function isRedisCacheProvider(): boolean {
    return (config.cache as { provider?: string } | undefined)?.provider === "redis";
}

function pruneDegradedRequestIds(): void {
    const now = Date.now();
    for (const [id, expiresAt] of degradedRequestIdSent) {
        if (expiresAt <= now) {
            degradedRequestIdSent.delete(id);
        }
    }
}

function degradedRequestIdWasSent(requestId: string): boolean {
    pruneDegradedRequestIds();
    const expiresAt = degradedRequestIdSent.get(requestId);
    if (!expiresAt) return false;
    if (expiresAt <= Date.now()) {
        degradedRequestIdSent.delete(requestId);
        return false;
    }
    return true;
}

function markDegradedRequestIdSent(requestId: string): void {
    degradedRequestIdSent.set(requestId, Date.now() + L1_REQUEST_TTL_SEC * 1000);
}

function userRouteDedupeKeySegment(pathTemplate: string): string {
    return pathTemplate.replace(/\//g, "_").replace(/:/g, "-");
}

function globalMinuteBucket(): number {
    return Math.floor(Date.now() / 60_000);
}

export class OpsIncidentEmailGate {
    constructor(
        private readonly internalOpsEmail: InternalOpsEmailService,
        private readonly cache?: CacheService
    ) {}

    async trySend(payload: OpsClientIncidentPayload): Promise<void> {
        const ops = config.ops as {
            clientIncidentEmailEnabled?: boolean;
            clientIncidentUserRouteDedupeSec?: number;
            clientIncidentGlobalCapPerMinute?: number;
        };

        if (ops.clientIncidentEmailEnabled === false) {
            logger.info({
                msg: "ops_incident_email_suppressed",
                reason: "disabled",
                request_id: payload.requestId,
                pathTemplate: payload.pathTemplate,
            });
            return;
        }

        const redisDedupe = isRedisCacheProvider() && Boolean(this.cache);
        if (!redisDedupe) {
            logger.info({
                msg: "ops_incident_dedupe_degraded",
                request_id: payload.requestId,
                pathTemplate: payload.pathTemplate,
            });
        }

        const l1Key = payload.requestId
            ? `ops:incident:sent:req:${payload.requestId}`
            : undefined;

        if (l1Key) {
            if (redisDedupe) {
                const alreadySent = await this.cache!.get(l1Key);
                if (alreadySent !== null && alreadySent !== undefined) {
                    logger.info({
                        msg: "ops_incident_email_suppressed",
                        reason: "request_id",
                        request_id: payload.requestId,
                        pathTemplate: payload.pathTemplate,
                    });
                    return;
                }
            } else if (degradedRequestIdWasSent(payload.requestId!)) {
                logger.info({
                    msg: "ops_incident_email_suppressed",
                    reason: "request_id",
                    request_id: payload.requestId,
                    pathTemplate: payload.pathTemplate,
                });
                return;
            }
        }

        const userKey = payload.publicUserId ?? payload.authUserId;
        const l2Key =
            redisDedupe && userKey
                ? `ops:incident:sent:ur:${userKey}:${userRouteDedupeKeySegment(payload.pathTemplate)}`
                : undefined;

        if (l2Key) {
            const userRouteSent = await this.cache!.get(l2Key);
            if (userRouteSent !== null && userRouteSent !== undefined) {
                logger.info({
                    msg: "ops_incident_email_suppressed",
                    reason: "user_route",
                    request_id: payload.requestId,
                    pathTemplate: payload.pathTemplate,
                    public_user_id: payload.publicUserId,
                    auth_user_id: payload.authUserId,
                });
                return;
            }
        }

        const cap = ops.clientIncidentGlobalCapPerMinute ?? 20;
        const l3Key = `ops:incident:count:global:${globalMinuteBucket()}`;
        let countThisMinute = 0;

        if (redisDedupe) {
            const raw = await this.cache!.get(l3Key);
            countThisMinute =
                typeof raw === "number" ? raw : Number.parseInt(String(raw ?? "0"), 10) || 0;
            if (countThisMinute >= cap) {
                logger.warn({
                    msg: "ops_incident_email_suppressed",
                    reason: "global_cap",
                    count_this_minute: countThisMinute,
                    cap,
                    sample_request_id: payload.requestId,
                    pathTemplate: payload.pathTemplate,
                });
                return;
            }
        }

        this.internalOpsEmail.notifyClientIncident(payload);

        if (l1Key) {
            if (redisDedupe) {
                await this.cache!.set(l1Key, 1, L1_REQUEST_TTL_SEC);
            } else if (payload.requestId) {
                markDegradedRequestIdSent(payload.requestId);
            }
        }

        if (l2Key) {
            const dedupeSec = ops.clientIncidentUserRouteDedupeSec ?? 900;
            await this.cache!.set(l2Key, 1, dedupeSec);
        }

        if (redisDedupe) {
            await this.cache!.set(l3Key, countThisMinute + 1, L3_BUCKET_TTL_SEC);
        }
    }
}