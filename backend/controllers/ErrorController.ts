import type { Request, Response, NextFunction } from "express";
import { logger } from "../utils/Logger";
import { Sentry } from "../connections/index";
import { AuthError } from "../errors/AuthError";
import { InfraError, ValidationError, DatabaseError, DatabaseEntityNotFoundError } from "../errors/InfraError";
import { RequestError } from "../errors/RequestError";
import { AppError } from "../errors/AppError";
import { SubscriptionError } from "../errors/SubscriptionError";
import type { AuthenticatedRequest } from "../guards/auth/types";
import { buildOpsClientIncidentPayload } from "../utils/ops/buildOpsClientIncidentPayload";
import type { OpsClientIncidentPayload } from "../utils/ops/opsClientIncidentFormat";

type RequestWithId = Request & { id?: string };

function requestIdFromReq(req: Request): string | undefined {
    return (req as RequestWithId).id;
}

function scheduleAuthenticatedOpsIncidentEmail(
    req: Request,
    statusCode: number,
    errorMessage: string,
    apiErrorType?: string
): void {
    if (statusCode < 500) return;
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user?.email && !authReq.user?.id) return;

    const payload = buildOpsClientIncidentPayload(req, {
        status: statusCode,
        errorMessage,
        apiErrorType,
    });

    const { opsIncidentEmailGate } = require("../services/index") as {
        opsIncidentEmailGate: { trySend: (p: OpsClientIncidentPayload) => Promise<void> };
    };

    void opsIncidentEmailGate.trySend(payload).catch((error: unknown) => {
        logger.warn({
            msg: "ops_incident_email_gate_failed",
            request_id: payload.requestId,
            error: error instanceof Error ? error.message : String(error),
        });
    });
}

/**
 * Global error handler. Handles known error types (RequestError, AuthError, InfraError)
 * and returns appropriate status and body. Unknown errors return 500.
 * Auth errors use statusCode from the error instance so "throw" in controllers
 * results in the correct HTTP response.
 */
export function errorHandler(
    err: unknown,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    const requestId = requestIdFromReq(req);

    if (err instanceof RequestError) {
        res.status(400).json({
            success: false,
            error: err.errorList,
            ...(requestId ? { requestId } : {}),
        });
        return;
    }

    if (err instanceof AuthError) {
        const errorDetails: Record<string, unknown> = {
            msg: "AuthError occurred",
            name: err.name,
            message: err.message,
            statusCode: err.statusCode,
            path: (req as Request & { path?: string }).path ?? req.url,
            method: req.method,
            ...(requestId ? { request_id: requestId } : {}),
        };
        if (err.metadata && Object.keys(err.metadata).length > 0) {
            errorDetails.metadata = err.metadata;
        }
        if (err.statusCode === 401) {
            errorDetails.msg = "401 Unauthorized - Authentication failed";
            logger.warn(errorDetails);
        } else {
            logger.warn(errorDetails);
        }
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            error: {
                type: err.name,
                message: err.message,
                ...err.metadata,
                ...(requestId ? { requestId } : {}),
            },
        });
        return;
    }

    if (err instanceof SubscriptionError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            error: {
                type: err.name,
                section: err.section,
                url: err.billingUrl,
                ...(requestId ? { requestId } : {}),
            },
        });
        return;
    }

    if (err instanceof ValidationError) {
        logger.warn({
            msg: "ValidationError",
            name: err.name,
            message: err.message,
            ...(requestId ? { request_id: requestId } : {}),
        });
        res.status(400).json({
            success: false,
            message: err.message,
            error: { type: err.name, message: err.message, ...(requestId ? { requestId } : {}) },
        });
        return;
    }

    if (err instanceof AppError) {
        logger.warn({
            msg: "AppError",
            name: err.name,
            message: err.message,
            statusCode: err.statusCode,
            ...(Object.keys(err.metadata).length > 0 ? { metadata: err.metadata } : {}),
            ...(requestId ? { request_id: requestId } : {}),
        });
        scheduleAuthenticatedOpsIncidentEmail(req, err.statusCode, err.message, err.name);
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            error: {
                type: err.name,
                message: err.message,
                ...(Object.keys(err.metadata).length > 0 ? err.metadata : {}),
                ...(requestId ? { requestId } : {}),
            },
        });
        return;
    }

    if (err instanceof InfraError) {
        logger.error({
            msg: "InfraError occurred",
            name: err.name,
            message: err.message,
            statusCode: err.statusCode,
            component: err.component,
            operation: err.operation,
            cause: err.cause instanceof Error ? { message: err.cause.message, stack: err.cause.stack } : err.cause,
            ...(requestId ? { request_id: requestId } : {}),
        });
        scheduleAuthenticatedOpsIncidentEmail(req, err.statusCode, err.message, err.name ?? "InfraError");
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            error: {
                type: err.name ?? "InfrastructureError",
                message: err.message,
                ...(requestId ? { requestId } : {}),
            },
        });
        return;
    }

    if (err instanceof DatabaseError) {
        const logPayload = {
            msg: "DatabaseError occurred",
            name: err.name,
            message: err.message,
            statusCode: err.statusCode,
            metadata: err.metadata,
            ...(requestId ? { request_id: requestId } : {}),
        };
        if (err instanceof DatabaseEntityNotFoundError) {
            logger.warn(logPayload);
        } else {
            logger.error(logPayload);
        }
        scheduleAuthenticatedOpsIncidentEmail(req, err.statusCode, err.message, err.name ?? "DatabaseError");
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            error: {
                type: err.name ?? "DatabaseError",
                message: err.message,
                ...(err.metadata && Object.keys(err.metadata).length > 0 ? err.metadata : {}),
                ...(requestId ? { requestId } : {}),
            },
        });
        return;
    }

    // Unknown errors — report to Sentry, then respond (never let Sentry throw or the client gets a generic Vercel text/plain 500).
    const message = err instanceof Error ? err.message : "Internal server error";
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    logger.error({
        msg: "Unexpected error",
        error: message,
        status,
        ...(requestId ? { request_id: requestId } : {}),
    });
    let eventId: string | undefined;
    try {
        eventId = Sentry.captureException(err) ?? undefined;
        if (eventId) {
            logger.info({
                msg: "Sentry event captured",
                eventId,
                hint: "If the event does not appear in Sentry: disable 'Filter out events from localhost' in Project Settings → Inbound Filters, then search by this eventId in Issues.",
                ...(requestId ? { request_id: requestId } : {}),
            });
        } else {
            logger.warn({
                msg: "Sentry did not capture event (filtered or SDK not inited)",
                ...(requestId ? { request_id: requestId } : {}),
            });
        }
    } catch (sentryErr) {
        logger.error({
            msg: "Sentry.captureException failed; continuing with HTTP response",
            error: sentryErr instanceof Error ? sentryErr.message : String(sentryErr),
            ...(requestId ? { request_id: requestId } : {}),
        });
    }

    const httpStatus = status >= 400 && status < 600 ? status : 500;
    const clientMessage =
        httpStatus >= 500 ? "An unexpected error occurred" : message;
    scheduleAuthenticatedOpsIncidentEmail(
        req,
        httpStatus,
        clientMessage,
        err instanceof Error ? err.name : "InternalServerError"
    );
    res.status(httpStatus).json({
        success: false,
        message: httpStatus >= 500 ? "Internal server error" : message,
        error: {
            type: err instanceof Error ? err.name : "InternalServerError",
            message: clientMessage,
            ...(requestId ? { requestId } : {}),
        },
    });
}