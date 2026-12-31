import type { Request } from "express";

import { config } from "../../config/GlobalConfig";
import { normalizeApiRoutePath } from "../../middlewares/publicRouteRegistry";
import { httpPathTemplateForRequest } from "../http/httpPathTemplate";

/** Collapsed Express path template for ops incident attribution (matches access logs). */
export function httpPathTemplateFromRequest(req: Request): string {
    const rawPrefix = (config.api as { prefix?: string }).prefix ?? "/api/v1";
    const apiPrefix = rawPrefix.replace(/\/+$/, "") || "/";
    const pathName = req.path;
    const routePath =
        pathName.startsWith(apiPrefix) || pathName === apiPrefix
            ? normalizeApiRoutePath(pathName, apiPrefix)
            : pathName;
    return httpPathTemplateForRequest(req, routePath);
}