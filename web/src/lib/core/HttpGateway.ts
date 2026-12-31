import { recordClientIncident } from '$lib/observability/lastClientIncident';
import { normalizeApiBaseUrl } from '$lib/utils/path';

/**
 * HTTP methods
 */
export enum HttpMethod {
	GET = 'GET',
	POST = 'POST',
	PUT = 'PUT',
	PATCH = 'PATCH',
	DELETE = 'DELETE',
	HEAD = 'HEAD',
	OPTIONS = 'OPTIONS'
}

/**
 * API request options
 */
export interface ApiRequestOptions {
	url: string;
	method: HttpMethod;
	headers?: Record<string, string>;
	params?: Record<string, string | number | boolean | null | undefined>;
	data?: unknown;
	withCredentials?: boolean;
	timeout?: number;
	responseType?: 'json' | 'text' | 'blob' | 'arraybuffer';
	retries?: number;
	retryDelay?: number;
	skipInterceptors?: boolean;
	cache?: RequestCache;
	signal?: AbortSignal;
	/** When provided (e.g. from SvelteKit load), use this instead of global fetch for correct cookie/URL handling */
	fetch?: typeof globalThis.fetch;
}

/**
 * API response
 */
export interface ApiResponse<T = unknown> {
	status: number;
	statusText: string;
	headers: Record<string, string>;
	data: T;
	request: ApiRequestOptions;
	ok: boolean;
}

/**
 * API error
 */
/** User-facing message from a failed API response body. */
export function messageFromApiError(error: unknown, fallback: string): string {
	if (error instanceof ApiError && typeof error.data === 'object' && error.data !== null) {
		const body = error.data as Record<string, unknown>;
		if (typeof body.message === 'string' && body.message.trim()) {
			return body.message;
		}
		const nested = body.error;
		if (typeof nested === 'object' && nested !== null && 'message' in nested) {
			const nestedMessage = (nested as { message?: unknown }).message;
			if (typeof nestedMessage === 'string' && nestedMessage.trim()) {
				return nestedMessage;
			}
		}
	}
	return fallback;
}

const UUID_PATTERN =
	/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

const API_ERROR_CODE_MESSAGES: Record<string, string> = {
	ORGANIZATION_NOT_FOUND: 'This workspace could not be found.',
	ORGANIZATION_FORBIDDEN: 'You do not have access to this workspace.',
	LAUNCH_BLOCKED_DURING_TRIAL:
		'Launch credits unlock after your subscription trial ends and your first invoice is paid.',
	FREE_LAUNCH_LIMIT_REACHED:
		'This workspace has already used its one free launch listing. Choose Standard or Premium, or buy credits under Account billing.',
	FREE_WEEKLY_LAUNCH_LIMIT_REACHED:
		'Free Launch allows five posts listed per week. Buy credits under Account billing for more this week.',
	LAUNCH_CHECKOUT_REQUIRED:
		'Standard and Premium launches require checkout. Open Account billing to complete payment.'
};

function apiErrorCodeFromBody(error: ApiError): string | undefined {
	if (error.code) return error.code;
	if (typeof error.data !== 'object' || error.data === null) return undefined;
	const body = error.data as Record<string, unknown>;
	const nested = body.error;
	if (typeof nested === 'object' && nested !== null) {
		const errorCode = (nested as Record<string, unknown>).errorCode;
		if (typeof errorCode === 'string') return errorCode;
	}
	return undefined;
}

/** Stable `errorCode` from an API error body (e.g. `FREE_LAUNCH_LIMIT_REACHED`). */
export function apiErrorCodeFromUnknown(error: unknown): string | undefined {
	if (error instanceof ApiError) return apiErrorCodeFromBody(error);
	return undefined;
}

/** Toast-safe API error text: known codes, no UUIDs, no raw server identifiers. */
function sanitizeUserFacingMessage(message: string, fallback: string): string {
	const trimmed = message.trim();
	if (!trimmed) return fallback;

	if (UUID_PATTERN.test(trimmed)) {
		UUID_PATTERN.lastIndex = 0;
		const withoutIds = trimmed
			.replace(UUID_PATTERN, '')
			.replace(/\s{2,}/g, ' ')
			.replace(/:\s*$/, '')
			.trim();
		if (/^organization not found/i.test(withoutIds)) {
			return API_ERROR_CODE_MESSAGES.ORGANIZATION_NOT_FOUND;
		}
		if (/^user not found/i.test(withoutIds)) {
			return 'User not found.';
		}
		return withoutIds || fallback;
	}

	return trimmed;
}

export type UserFacingApiErrorMessageOptions = {
	/** When false, omits the server reference line (e.g. when persisting incident context). */
	appendRequestReference?: boolean;
};

export function resolveRequestIdFromApiResponse(
	headers: Record<string, string>,
	data: unknown
): string | undefined {
	const fromHeader = headers['x-request-id']?.trim();
	if (fromHeader) return fromHeader;
	if (typeof data !== 'object' || data === null) return undefined;
	const body = data as Record<string, unknown>;
	if (typeof body.requestId === 'string' && body.requestId.trim()) {
		return body.requestId.trim();
	}
	const nested = body.error;
	if (typeof nested === 'object' && nested !== null) {
		const nestedId = (nested as { requestId?: unknown }).requestId;
		if (typeof nestedId === 'string' && nestedId.trim()) {
			return nestedId.trim();
		}
	}
	return undefined;
}

export function userFacingApiErrorMessage(
	error: unknown,
	fallback: string,
	options?: UserFacingApiErrorMessageOptions
): string {
	if (!(error instanceof ApiError)) return fallback;
	const code = apiErrorCodeFromBody(error);
	if (code && API_ERROR_CODE_MESSAGES[code]) {
		return API_ERROR_CODE_MESSAGES[code];
	}
	const base = sanitizeUserFacingMessage(messageFromApiError(error, fallback), fallback);
	if (error.status === 429 && typeof error.data === 'object' && error.data !== null) {
		const body = error.data as Record<string, unknown>;
		const parts = [base];
		if (typeof body.limiter === 'string' && body.limiter.trim()) {
			parts.push(`Limiter: ${body.limiter.trim()}.`);
		}
		if (typeof body.max === 'number' && typeof body.windowMs === 'number' && body.windowMs > 0) {
			const hours = Math.round(body.windowMs / 3_600_000);
			const windowLabel =
				hours >= 1 && body.windowMs % 3_600_000 === 0
					? `${hours}h`
					: `${Math.round(body.windowMs / 60_000)}m`;
			parts.push(`Cap: ${body.max} requests per ${windowLabel}.`);
		}
		if (typeof body.retryAfter === 'number' && body.retryAfter > 0) {
			parts.push(`Retry after ~${body.retryAfter}s (or when the window resets).`);
		}
		if (error.request?.method && error.request?.url) {
			parts.push(`Request: ${error.request.method} ${error.request.url}.`);
		}
		return parts.join(' ');
	}
	if (
		options?.appendRequestReference !== false &&
		error.status >= 500 &&
		error.requestId
	) {
		return `${base} Reference: ${error.requestId}.`;
	}
	return base;
}

function recordFailedApiResponse(error: ApiError): void {
	const fallback = `Request failed with status ${error.status}`;
	recordClientIncident({
		status: error.status,
		method: error.request.method ?? HttpMethod.GET,
		url: error.request.url,
		requestId: error.requestId,
		message: userFacingApiErrorMessage(error, fallback, { appendRequestReference: false })
	});
}

function throwApiError<T>(response: ApiResponse<T>): never {
	const apiError = new ApiError(`Request failed with status ${response.status}`, response);
	recordFailedApiResponse(apiError);
	throw apiError;
}

export function isApiError(error: unknown): error is ApiError {
	return error instanceof ApiError;
}

/** HTTP status from `ApiError` or duck-typed fetch errors (SSR bundles may duplicate the class). */
export function apiErrorHttpStatus(error: unknown): number | undefined {
	if (error instanceof ApiError) return error.status;
	if (typeof error === 'object' && error !== null && 'status' in error) {
		const status = (error as { status: unknown }).status;
		return typeof status === 'number' ? status : undefined;
	}
	return undefined;
}

/** Map HTTP 404 or 403 to `fallback` (public detail reads). Other failures (including 429) still throw. */
export async function withNotFoundFallback<T>(run: () => Promise<T>, fallback: T): Promise<T> {
	try {
		return await run();
	} catch (error) {
		const status = apiErrorHttpStatus(error);
		if (status === 404 || status === 403) return fallback;
		throw error;
	}
}

/** Map 4xx API errors (missing resource, rate limit) to `fallback` so optional SSR blocks do not 500. */
export async function withClientErrorFallback<T>(run: () => Promise<T>, fallback: T): Promise<T> {
	try {
		return await run();
	} catch (error) {
		const status = apiErrorHttpStatus(error);
		if (status !== undefined && status >= 400 && status < 500) return fallback;
		throw error;
	}
}

/** Map any API or transport failure to `fallback` for optional public CMS blocks (listings preview, etc.). */
export async function withOptionalCmsFallback<T>(run: () => Promise<T>, fallback: T): Promise<T> {
	try {
		return await run();
	} catch {
		return fallback;
	}
}

export class ApiError extends Error {
	public status: number;
	public statusText: string;
	public data: unknown;
	public request: ApiRequestOptions;
	public code?: string;
	public requestId?: string;

	constructor(message: string, response: ApiResponse) {
		super(message);
		this.name = 'ApiError';
		this.status = response.status;
		this.statusText = response.statusText;
		this.data = response.data;
		this.request = response.request;
		this.requestId = resolveRequestIdFromApiResponse(response.headers, response.data);
		if (
			typeof this.data === 'object' &&
			this.data !== null &&
			'code' in this.data &&
			typeof (this.data as Record<string, unknown>).code === 'string'
		) {
			this.code = (this.data as Record<string, unknown>).code as string;
		}
	}
}

export type RequestInterceptor = (
	options: ApiRequestOptions
) => Promise<ApiRequestOptions> | ApiRequestOptions;

export type ResponseInterceptor = <T>(response: ApiResponse<T>) => Promise<ApiResponse<T>> | ApiResponse<T>;

export type ErrorInterceptor = (error: ApiError) => Promise<ApiResponse | ApiError> | ApiResponse | ApiError;

/** Merge optional caller `signal` with a request timeout for `fetch`. */
export function resolveRequestAbortSignal(options: {
	signal?: AbortSignal;
	timeout?: number;
}): AbortSignal | undefined {
	const { signal, timeout } = options;
	if (timeout !== undefined && timeout > 0) {
		const timeoutSignal = AbortSignal.timeout(timeout);
		if (signal) {
			return AbortSignal.any([signal, timeoutSignal]);
		}
		return timeoutSignal;
	}
	return signal;
}

export class HttpGateway {
	private baseUrl: string;
	private defaultOptions: Partial<ApiRequestOptions>;
	private requestInterceptors: RequestInterceptor[];

	constructor(baseUrl = '', defaultOptions: Partial<ApiRequestOptions> = {}) {
		this.baseUrl = normalizeApiBaseUrl(baseUrl);
		this.defaultOptions = {
			method: HttpMethod.GET,
			headers: {
				'Content-Type': 'application/json',
				Accept: 'application/json'
			},
			responseType: 'json',
			retries: 0,
			retryDelay: 1000,
			...defaultOptions
		};
		this.requestInterceptors = [];
	}

	public addRequestInterceptor(interceptor: RequestInterceptor): () => void {
		this.requestInterceptors.push(interceptor);
		return () => {
			const index = this.requestInterceptors.indexOf(interceptor);
			if (index !== -1) this.requestInterceptors.splice(index, 1);
		};
	}

	public async request<T = unknown>(options: Partial<ApiRequestOptions>): Promise<ApiResponse<T>> {
		let requestOptions = this.prepareRequestOptions(options);
		if (!requestOptions.skipInterceptors) {
			for (const interceptor of this.requestInterceptors) {
				requestOptions = await interceptor(requestOptions);
			}
		}
		return this.executeRequest<T>(requestOptions);
	}

	private async executeRequest<T = unknown>(options: ApiRequestOptions): Promise<ApiResponse<T>> {
		const {
			url,
			method,
			data,
			params,
			withCredentials,
			responseType,
			fetch: customFetch,
			signal,
			timeout
		} = options;
		const headers: Record<string, string> = { ...(options.headers ?? {}) };

		// Multipart uploads: default Content-Type is application/json; if we keep it, fetch may not
		// send FormData correctly and the server never sees req.file / multer fields.
		if (data instanceof FormData) {
			delete headers['Content-Type'];
			delete headers['content-type'];
		}

		const fullUrl = this.buildUrl(url, params);
		const contentType = headers['Content-Type'] ?? headers['content-type'] ?? '';
		const fetchOptions: RequestInit = {
			method,
			headers,
			credentials: withCredentials ? 'include' : 'same-origin'
		};
		if (options.cache !== undefined) {
			fetchOptions.cache = options.cache;
		}
		const abortSignal = resolveRequestAbortSignal({ signal, timeout });
		if (abortSignal) {
			fetchOptions.signal = abortSignal;
		}
		if (method !== HttpMethod.GET && data !== undefined) {
			if (data instanceof FormData) {
				fetchOptions.body = data;
			} else if (contentType.includes('application/json')) {
				fetchOptions.body = JSON.stringify(data);
			} else {
				fetchOptions.body = data as BodyInit;
			}
		}
		const fetchFn = customFetch ?? (typeof globalThis !== 'undefined' ? globalThis.fetch : undefined);
		if (!fetchFn) throw new Error('No fetch implementation available');
		const res = await fetchFn(fullUrl, fetchOptions);
		const responseHeaders: Record<string, string> = {};
		res.headers.forEach((v, k) => {
			responseHeaders[k] = v;
		});

		const effectiveType = responseType ?? 'json';
		let responseData: T;
		if (effectiveType === 'blob') {
			responseData = (await res.blob()) as T;
		} else if (effectiveType === 'arraybuffer') {
			responseData = (await res.arrayBuffer()) as T;
		} else {
			const text = await res.text();
			if (effectiveType === 'json' && text) {
				try {
					responseData = JSON.parse(text) as T;
				} catch {
					throwApiError<T>({
						status: res.status,
						statusText: res.statusText,
						headers: responseHeaders,
						data: { message: 'Response was not JSON' },
						request: options,
						ok: false
					});
				}
			} else {
				responseData = text as T;
			}
		}

		const response: ApiResponse<T> = {
			status: res.status,
			statusText: res.statusText,
			headers: responseHeaders,
			data: responseData,
			request: options,
			ok: res.ok
		};
		if (!res.ok) throwApiError(response);
		return response;
	}

	private prepareRequestOptions(options: Partial<ApiRequestOptions>): ApiRequestOptions {
		return {
			...this.defaultOptions,
			...options,
			headers: { ...this.defaultOptions.headers, ...options.headers }
		} as ApiRequestOptions;
	}

	private buildUrl(
		url: string,
		params?: Record<string, string | number | boolean | null | undefined>
	): string {
		const base = this.baseUrl;
		const path = url.startsWith('/') ? url : `/${url}`;
		let full = `${base}${path}`;
		if (params && Object.keys(params).length > 0) {
			const sp = new URLSearchParams();
			Object.entries(params).forEach(([k, v]) => {
				if (v !== undefined && v !== null) sp.append(k, String(v));
			});
			const q = sp.toString();
			if (q) full += (full.includes('?') ? '&' : '?') + q;
		}
		return full;
	}

	public async get<T = unknown>(
		url: string,
		params?: Record<string, string | number | boolean | null | undefined>,
		options?: Partial<ApiRequestOptions>
	): Promise<ApiResponse<T>> {
		return this.request<T>({ method: HttpMethod.GET, url, params, ...options });
	}

	public async post<T = unknown>(
		url: string,
		data?: unknown,
		options?: Partial<ApiRequestOptions>
	): Promise<ApiResponse<T>> {
		return this.request<T>({ method: HttpMethod.POST, url, data, ...options });
	}

	public async put<T = unknown>(
		url: string,
		data?: unknown,
		options?: Partial<ApiRequestOptions>
	): Promise<ApiResponse<T>> {
		return this.request<T>({ method: HttpMethod.PUT, url, data, ...options });
	}

	public async patch<T = unknown>(
		url: string,
		data?: unknown,
		options?: Partial<ApiRequestOptions>
	): Promise<ApiResponse<T>> {
		return this.request<T>({ method: HttpMethod.PATCH, url, data, ...options });
	}

	public async delete<T = unknown>(
		url: string,
		options?: Partial<ApiRequestOptions>
	): Promise<ApiResponse<T>> {
		return this.request<T>({ method: HttpMethod.DELETE, url, ...options });
	}
}
