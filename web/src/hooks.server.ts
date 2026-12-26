import { redirect, type Handle, type HandleFetch } from '@sveltejs/kit';

import { building } from '$app/environment';
import { env } from '$env/dynamic/private';

import {
	getRootPathMaintenance,
	isWriteFreezeMode,
	parseMaintenanceMode,
	shouldRedirectToMaintenance
} from '$lib/maintenance/maintenanceMode';
import { ensureUtf8CharsetResponse } from '$lib/utils/ensureUtf8CharsetResponse';
import {
	getRootPathCatalogManagerSegment,
	getRootPathSecretAdminArea
} from '$lib/area-admin/constants/getRootPathSecretAdminArea';
import {
	getRootPathPublicAgent,
	getRootPathPublicAgents
} from '$lib/area-public/constants/getRootPathPublicAgents';
import {
	PUBLIC_AGENT_LEGACY_MCP_SLUG_REDIRECTS,
	PUBLIC_MCP_SETUP_GUIDE_LEGACY_SEGMENTS
} from '$lib/area-public/constants/publicMcpLegacySlugRedirects';
import {
	getRootPathPublicSocialAutopilotLanding,
	PUBLIC_SOCIAL_AUTOPILOT_LANDING_LEGACY_PATH
} from '$lib/area-public/constants/getRootPathPublicSocialAutopilotLanding';
import {
	LEGACY_ACCOUNT_LAUNCHES_PATH_SEGMENT,
	accountBillingBasePathSegment,
	accountBillingCanonicalPathSegment,
	accountBillingRequestNeedsCanonicalRedirect,
	accountLaunchesLegacyRedirectPathSegment
} from '$lib/billing/constants/accountBillingTabs';
import { appendVisitorClientIpHeaders, isSsrBackendApiRequest } from '$lib/server/ssr';
import { MARKETING_DEFAULT_THEME, resolveRouteDefaultTheme } from '$lib/ui/daisyui/appThemes';
import { route } from '$lib/utils/path';

const LEGACY_SECRET_ADMIN_LISTING_MANAGER_SEGMENT = 'listing-manager';

/**
 * Forward `/api/*` (and local `/uploads/*`) to the backend when:
 * - `OPENQUOK_API_PROXY_TARGET` is set (Docker self-host: `http://api:3000`; overrides `VITE_API_BASE_URL` when both are set), or
 * - Vite dev (`import.meta.env.DEV`) with optional `DEV_BACKEND_PROXY_TARGET`, or
 * - production with `VITE_API_BASE_URL` (split www + api on Vercel).
 *
 * Same-origin relative API paths then work in the browser and in SSR (`event.fetch`).
 */
const DEFAULT_DEV_BACKEND_ORIGIN = 'http://localhost:3000';

function shouldProxyPathname(pathname: string): boolean {
	return pathname.startsWith('/api') || pathname.startsWith('/uploads');
}

function resolveBackendProxyOrigin(): string | null {
	const composeTarget =
		typeof process.env.OPENQUOK_API_PROXY_TARGET === 'string'
			? process.env.OPENQUOK_API_PROXY_TARGET.trim()
			: '';
	if (composeTarget) {
		return composeTarget.replace(/\/+$/, '');
	}
	if (import.meta.env.DEV) {
		const devTarget =
			typeof process.env.DEV_BACKEND_PROXY_TARGET === 'string'
				? process.env.DEV_BACKEND_PROXY_TARGET.trim()
				: '';
		return (devTarget || DEFAULT_DEV_BACKEND_ORIGIN).replace(/\/+$/, '');
	}
	const viteApiBase =
		typeof process.env.VITE_API_BASE_URL === 'string' ? process.env.VITE_API_BASE_URL.trim() : '';
	if (viteApiBase) {
		return viteApiBase.replace(/\/+$/, '');
	}
	return null;
}

/** `Headers` iteration merges `Set-Cookie`; browsers need each cookie appended separately. */
function forwardUpstreamResponse(upstream: Response): Response {
	const out = new Headers();
	for (const [key, value] of upstream.headers) {
		if (key.toLowerCase() === 'set-cookie') continue;
		out.append(key, value);
	}
	const cookies: string[] =
		typeof upstream.headers.getSetCookie === 'function' ? upstream.headers.getSetCookie() : [];
	if (cookies.length === 0) {
		const single = upstream.headers.get('set-cookie');
		if (single) cookies.push(single);
	}
	for (const c of cookies) {
		out.append('Set-Cookie', c);
	}
	return new Response(upstream.body, {
		status: upstream.status,
		statusText: upstream.statusText,
		headers: out
	});
}

/**
 * During build/prerender, leave `Content-Type: text/html` alone. Kit only treats an exact
 * `text/html` match as HTML (`type === 'text/html'`); adding `charset=utf-8` makes it
 * write extensionless files that Vercel then serves as `application/octet-stream`
 * (browser downloads named after the last path segment, e.g. `cursor`).
 */
function maybeEnsureUtf8Charset(response: Response): Response {
	if (building) return response;
	return ensureUtf8CharsetResponse(response);
}

export const handle: Handle = async ({ event, resolve }) => {
	const backendOrigin = resolveBackendProxyOrigin();
	if (backendOrigin && shouldProxyPathname(event.url.pathname)) {
		const targetUrl = `${backendOrigin}${event.url.pathname}${event.url.search}`;

		const headers = new Headers(event.request.headers);
		headers.delete('host');
		headers.delete('connection');

		let clientAddress: string | undefined;
		try {
			clientAddress = event.getClientAddress();
		} catch {
			// Vite dev SSR cannot always resolve a client IP for proxied `/api` fetches.
			clientAddress = undefined;
		}
		appendVisitorClientIpHeaders(event.request.headers, headers, clientAddress);

		const init: RequestInit = {
			method: event.request.method,
			headers,
			redirect: 'manual'
		};

		if (event.request.method !== 'GET' && event.request.method !== 'HEAD') {
			init.body = await event.request.arrayBuffer();
		}

		const upstream = await fetch(targetUrl, init);
		return forwardUpstreamResponse(upstream);
	}

	if (
		isWriteFreezeMode(parseMaintenanceMode(env.MAINTENANCE_MODE)) &&
		shouldRedirectToMaintenance(event.url.pathname)
	) {
		redirect(302, route(getRootPathMaintenance()));
	}

	const legacySocialAutopilotPath = route(`/${PUBLIC_SOCIAL_AUTOPILOT_LANDING_LEGACY_PATH}`);
	if (event.url.pathname === legacySocialAutopilotPath) {
		redirect(308, route(getRootPathPublicSocialAutopilotLanding()));
	}

	const agentsRoot = route(`/${getRootPathPublicAgents()}`);
	for (const [legacySlug, canonicalSlug] of Object.entries(PUBLIC_AGENT_LEGACY_MCP_SLUG_REDIRECTS)) {
		const legacyBase = `${agentsRoot}/${legacySlug}`;
		if (event.url.pathname === legacyBase || event.url.pathname.startsWith(`${legacyBase}/`)) {
			const suffix = event.url.pathname.slice(legacyBase.length);
			redirect(
				308,
				`${route(getRootPathPublicAgent(canonicalSlug))}${suffix}${event.url.search}`
			);
		}
	}

	const mcpGuidesRoot = route('/docs/mcp-setup-guides');
	for (const [legacySegment, canonicalSegment] of Object.entries(PUBLIC_MCP_SETUP_GUIDE_LEGACY_SEGMENTS)) {
		const legacyDoc = `${mcpGuidesRoot}/${legacySegment}`;
		if (event.url.pathname === legacyDoc || event.url.pathname.startsWith(`${legacyDoc}/`)) {
			const suffix = event.url.pathname.slice(legacyDoc.length);
			redirect(308, `${mcpGuidesRoot}/${canonicalSegment}${suffix}${event.url.search}`);
		}
	}

	const legacyAccountLaunchesPath = route(LEGACY_ACCOUNT_LAUNCHES_PATH_SEGMENT);
	if (event.url.pathname === legacyAccountLaunchesPath) {
		const target = route(accountLaunchesLegacyRedirectPathSegment(event.url.searchParams));
		redirect(308, `${target}${event.url.hash}`);
	}

	const accountBillingPath = route(accountBillingBasePathSegment());
	if (
		event.url.pathname === accountBillingPath &&
		accountBillingRequestNeedsCanonicalRedirect(event.url.searchParams)
	) {
		const target = route(accountBillingCanonicalPathSegment(event.url.searchParams));
		redirect(308, `${target}${event.url.hash}`);
	}

	const legacyListingManagerPrefix = route(
		`${getRootPathSecretAdminArea()}/${LEGACY_SECRET_ADMIN_LISTING_MANAGER_SEGMENT}`
	);
	if (
		event.url.pathname === legacyListingManagerPrefix ||
		event.url.pathname.startsWith(`${legacyListingManagerPrefix}/`)
	) {
		const suffix = event.url.pathname.slice(legacyListingManagerPrefix.length);
		const catalogManagerPath = route(
			`${getRootPathSecretAdminArea()}/${getRootPathCatalogManagerSegment()}${suffix}`
		);
		redirect(302, `${catalogManagerPath}${event.url.search}`);
	}

	const routeTheme = resolveRouteDefaultTheme(event.url.pathname);
	const response = await resolve(event, {
		transformPageChunk({ html, done }) {
			if (!done || routeTheme === MARKETING_DEFAULT_THEME) return html;
			return html.replace('data-theme="forest"', `data-theme="${routeTheme}"`);
		}
	});
	return maybeEnsureUtf8Charset(response);
};

export const handleFetch: HandleFetch = async ({ event, request, fetch }) => {
	if (!isSsrBackendApiRequest(new URL(request.url))) {
		return fetch(request);
	}

	const headers = new Headers(request.headers);
	let clientAddress: string | undefined;
	try {
		clientAddress = event.getClientAddress();
	} catch {
		clientAddress = undefined;
	}
	appendVisitorClientIpHeaders(event.request.headers, headers, clientAddress);

	return fetch(new Request(request, { headers }));
};
