/// <reference types="jest" />
import { faker } from "@faker-js/faker";
import {
    buildOpsAgentIncidentBundle,
    formatOpsClientIncidentEmail,
    type OpsClientIncidentPayload,
} from "./opsClientIncidentFormat";

describe("opsClientIncidentFormat", () => {
    it("buildOpsAgentIncidentBundle omits empty optional fields", () => {
        const payload: OpsClientIncidentPayload = {
            method: "GET",
            path: "/api/v1/health",
            pathTemplate: "/health",
            status: 503,
            errorMessage: "Unavailable",
            occurredAtUtc: "2026-01-01T00:00:00.000Z",
        };

        expect(buildOpsAgentIncidentBundle(payload)).toEqual({
            occurred_at_utc: payload.occurredAtUtc,
            http_method: "GET",
            http_path: "/api/v1/health",
            path_template: "/health",
            status: 503,
            error_message: "Unavailable",
        });
    });

    it("formatOpsClientIncidentEmail includes FACTS and fenced JSON bundle", () => {
        const requestId = faker.string.uuid();
        const payload: OpsClientIncidentPayload = {
            requestId,
            method: "PATCH",
            path: "/api/v1/users/me",
            pathTemplate: "/users/me",
            status: 500,
            errorMessage: "DB timeout",
            apiErrorType: "DatabaseError",
            userEmail: "user@example.com",
            occurredAtUtc: "2026-06-15T12:00:00.000Z",
        };

        const { subject, text } = formatOpsClientIncidentEmail({ payload });

        expect(subject).toBe("OpenQuok incident: 500 PATCH /api/v1/users/me");
        expect(text).toContain("FACTS");
        expect(text).toContain("Request id: " + requestId);
        expect(text).toContain("OPENQUOK_AGENT_BUNDLE");
        expect(text).toContain('"error_message": "DB timeout"');
    });
});