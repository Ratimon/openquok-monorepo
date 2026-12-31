import type { ConfigObject } from "../config/GlobalConfig";
import type { Express, Request, Response, NextFunction } from "express";

import type { AuthenticatedRequest } from "../guards/auth/types";
import { normalizeApiRoutePath } from "./publicRouteRegistry";
import { httpPathTemplateForRequest } from "../utils/http/httpPathTemplate";
import { logger } from "../utils/Logger";

type ObservabilityConfig = {
	accessLogEnabled?: boolean;
	logHttpPathTemplates?: boolean;
};

function apiRoutePathForRequest(req: Request, apiPrefix: string): string {
	const pathName = req.path;
	return pathName.startsWith(apiPrefix) || pathName === apiPrefix
		? normalizeApiRoutePath(pathName, apiPrefix)
		: pathName;
}

export function applyHttpPathTemplateLogging(app: Express, config: ConfigObject): void {
	const observability = config.observability as ObservabilityConfig | undefined;
	const accessLogEnabled = observability?.accessLogEnabled === true;
	const logHttpPathTemplates = observability?.logHttpPathTemplates === true;

	if (!accessLogEnabled && !logHttpPathTemplates) {
		return;
	}

	const rawPrefix = (config.api as { prefix?: string })?.prefix ?? "/api/v1";
	const apiPrefix = rawPrefix.replace(/\/+$/, "") || "/";

	app.use((req: Request, res: Response, next: NextFunction) => {
		const startedAt = Date.now();
		res.on("finish", () => {
			const routePath = apiRoutePathForRequest(req, apiPrefix);
			const pathTemplate = httpPathTemplateForRequest(req, routePath);
			const durationMs = Date.now() - startedAt;

			if (accessLogEnabled) {
				const authReq = req as AuthenticatedRequest & { id?: string };
				const payload: Record<string, unknown> = {
					msg: "http_access",
					request_id: authReq.id,
					method: req.method,
					pathTemplate,
					status: res.statusCode,
					duration_ms: durationMs,
				};
				const user = authReq.user;
				if (user?.id) {
					payload.user_id = user.id;
				}
				if (user?.publicId) {
					payload.public_user_id = user.publicId;
				}
				if (user?.email) {
					payload.user_email = user.email;
				}
				logger.info(payload);
			}

			if (logHttpPathTemplates) {
				logger.info({
					msg: "http_path",
					method: req.method,
					pathTemplate,
					status: res.statusCode,
					durationMs,
				});
			}
		});
		next();
	});

	if (accessLogEnabled) {
		logger.info({ msg: "[Setup] HTTP access logging enabled" });
	}
	if (logHttpPathTemplates) {
		logger.info({ msg: "[Setup] HTTP path-template logging enabled" });
	}
}