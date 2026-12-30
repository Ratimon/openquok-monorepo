import { redactSecretsInUrl } from "./redactUrlSecrets.js";

const DEFAULT_FETCH_TIMEOUT_MS = 60_000;

export type FetchWithTimeoutInit = RequestInit & { timeoutMs?: number };

/**
 * `fetch` with {@link AbortSignal.timeout}. Surfaces a clear error when the request stalls.
 */
export async function fetchWithTimeout(url: string, init: FetchWithTimeoutInit = {}): Promise<Response> {
    const { timeoutMs = DEFAULT_FETCH_TIMEOUT_MS, ...rest } = init;
    try {
        return await fetch(url, { ...rest, signal: AbortSignal.timeout(timeoutMs) });
    } catch (error) {
        if (error instanceof Error && error.name === "TimeoutError") {
            throw new Error(
                `HTTP request timed out after ${timeoutMs}ms (${redactSecretsInUrl(url)})`
            );
        }
        throw error;
    }
}

export { DEFAULT_FETCH_TIMEOUT_MS };