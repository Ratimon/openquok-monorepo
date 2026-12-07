import { base } from '$app/paths';

/**
 * Trim and remove trailing slashes from an API origin (e.g. `VITE_API_BASE_URL`) so
 * joining with paths like `/api/v1/...` never produces `//` (which can redirect and break CORS preflight).
 */
export function normalizeApiBaseUrl(baseUrl: string): string {
	return baseUrl.trim().replace(/\/+$/, '');
}

/**
 * Build absolute URL for a path (client-side only; on server returns path as-is).
 */
export function absoluteUrl(path: string): string {
	if (typeof window === 'undefined') {
		return path.startsWith('/') ? path : `/${path}`;
	}
	const base = window.location.origin;
	const p = path.startsWith('/') ? path : `/${path}`;
	return `${base}${p}`;
}

/**
 * Configured deploy base (`/myapp`), not Kit's per-page relative `..` segments when `paths.relative` is on.
 * Prepending relative `base` to `/sign-up` or `/pwa/favicon.svg` breaks prerender link crawling on nested routes.
 */
export function configuredAppBasePath(): string {
	const kitBase = base;
	if (kitBase.length > 0 && !kitBase.startsWith('.') && kitBase !== '/') {
		return kitBase;
	}
	return '';
}

/** Path for static assets and same-origin links. Absolute http(s) URLs are returned unchanged. */
export function url(p: string): string {
	const trimmed = p.trim();
	if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
		return trimmed;
	}
	const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
	return `${configuredAppBasePath()}${path}`;
}

/** Normalize path for comparison (ensure leading slash, no trailing except root). */
export function route(p: string): string {
	if (!p || p === '/') return '/';
	return p.startsWith('/') ? p : `/${p}`;
}

export function isSameRoute(a: string, b: string): boolean {
	return a === b || a === route(b) || route(a) === route(b);
}

export function isParentRoute(a: string, b: string): boolean {
	const r = route(b);
	if (r === '/') return true;
	return a.startsWith(r) || route(a).startsWith(r);
}
