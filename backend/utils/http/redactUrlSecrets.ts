/** Strip common secret query params before logging or reporting errors. */
export function redactSecretsInUrl(url: string): string {
    try {
        const parsed = new URL(url);
        for (const key of ["access_token", "client_secret", "api_key"]) {
            if (parsed.searchParams.has(key)) {
                parsed.searchParams.set(key, "[REDACTED]");
            }
        }
        return parsed.toString();
    } catch {
        return url.replace(/access_token=[^&]+/gi, "access_token=[REDACTED]");
    }
}

export function redactSecretsInText(text: string): string {
    return text
        .replace(/access_token=[^&\s)]+/gi, "access_token=[REDACTED]")
        .replace(/\d+\|[0-9a-f]{32}/gi, "[REDACTED_APP_TOKEN]");
}