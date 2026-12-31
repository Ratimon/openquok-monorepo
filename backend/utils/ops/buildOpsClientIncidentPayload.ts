import type { Request } from "express";

import type { AuthenticatedRequest } from "../../guards/auth/types";
import type { OpsClientIncidentPayload } from "./opsClientIncidentFormat";
import { httpPathTemplateFromRequest } from "./httpPathTemplateFromRequest";

export function buildOpsClientIncidentPayload(
    req: Request,
    params: {
        status: number;
        errorMessage: string;
        apiErrorType?: string;
        occurredAtUtc?: string;
    }
): OpsClientIncidentPayload {
    const authReq = req as AuthenticatedRequest & { id?: string };
    const user = authReq.user;
    const path = (req as Request & { path?: string }).path ?? req.url;

    return {
        requestId: authReq.id,
        method: req.method,
        path,
        pathTemplate: httpPathTemplateFromRequest(req),
        status: params.status,
        errorMessage: params.errorMessage,
        apiErrorType: params.apiErrorType,
        userEmail: user?.email,
        authUserId: user?.id,
        publicUserId: user?.publicId,
        occurredAtUtc: params.occurredAtUtc ?? new Date().toISOString(),
    };
}