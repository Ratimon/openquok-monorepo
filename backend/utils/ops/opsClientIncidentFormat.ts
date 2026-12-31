export type OpsClientIncidentPayload = {
    requestId?: string;
    method: string;
    path: string;
    pathTemplate: string;
    status: number;
    errorMessage: string;
    apiErrorType?: string;
    userEmail?: string;
    authUserId?: string;
    publicUserId?: string;
    occurredAtUtc: string;
};

export type OpsAgentIncidentBundle = {
    user_email?: string;
    occurred_at_utc: string;
    http_method: string;
    http_path: string;
    path_template: string;
    status: number;
    request_id?: string;
    api_error_type?: string;
    error_message: string;
    auth_user_id?: string;
    public_user_id?: string;
};

export function buildOpsAgentIncidentBundle(payload: OpsClientIncidentPayload): OpsAgentIncidentBundle {
    const bundle: OpsAgentIncidentBundle = {
        occurred_at_utc: payload.occurredAtUtc,
        http_method: payload.method,
        http_path: payload.path,
        path_template: payload.pathTemplate,
        status: payload.status,
        error_message: payload.errorMessage,
    };
    if (payload.userEmail) bundle.user_email = payload.userEmail;
    if (payload.requestId) bundle.request_id = payload.requestId;
    if (payload.apiErrorType) bundle.api_error_type = payload.apiErrorType;
    if (payload.authUserId) bundle.auth_user_id = payload.authUserId;
    if (payload.publicUserId) bundle.public_user_id = payload.publicUserId;
    return bundle;
}

export type FeedbackClientContextPayload = {
    occurred_at: string;
    status: number;
    method: string;
    url: string;
    request_id?: string;
    message: string;
};

export function feedbackClientContextToIncidentPayload(
    context: FeedbackClientContextPayload,
    options?: {
        userEmail?: string;
        authUserId?: string;
        publicUserId?: string;
    }
): OpsClientIncidentPayload {
    let path = context.url;
    try {
        path = new URL(context.url).pathname;
    } catch {
        // Keep full URL when parsing fails.
    }

    return {
        method: context.method,
        path,
        pathTemplate: path,
        status: context.status,
        errorMessage: context.message,
        requestId: context.request_id,
        occurredAtUtc: context.occurred_at,
        userEmail: options?.userEmail,
        authUserId: options?.authUserId,
        publicUserId: options?.publicUserId,
    };
}

export function formatOpsClientIncidentEmail(params: {
    payload: OpsClientIncidentPayload;
}): { subject: string; text: string } {
    const { payload } = params;
    const subject = `OpenQuok incident: ${payload.status} ${payload.method} ${payload.path}`;
    const factLines = [
        "FACTS",
        `Time (UTC): ${payload.occurredAtUtc}`,
        payload.userEmail ? `User email: ${payload.userEmail}` : null,
        payload.publicUserId ? `Public user id: ${payload.publicUserId}` : null,
        payload.authUserId ? `Auth user id: ${payload.authUserId}` : null,
        `HTTP: ${payload.method} ${payload.path}`,
        `Path template: ${payload.pathTemplate}`,
        `Status: ${payload.status}`,
        payload.requestId ? `Request id: ${payload.requestId}` : null,
        payload.apiErrorType ? `API error type: ${payload.apiErrorType}` : null,
        `Message: ${payload.errorMessage}`,
    ].filter((line): line is string => Boolean(line));

    const bundle = buildOpsAgentIncidentBundle(payload);
    const text = `${factLines.join("\n")}\n\nOPENQUOK_AGENT_BUNDLE\n\`\`\`json\n${JSON.stringify(bundle, null, 2)}\n\`\`\``;

    return { subject, text };
}