import { getRootPathAccount, getRootPathCalendar } from '$lib/area-protected/getRootPathProtectedArea';
import { isHostedMarketingPath } from '$lib/utils/hostedMarketingHref';
import { route } from '$lib/utils/path';
import {
	getRootPathCliDevice,
	getRootPathJoinOrg,
	getRootPathOauthAuthorize,
	getRootPathSignin,
	getRootPathSignup
} from '$lib/user-auth/constants/getRootpathUserAuth';

const DENIED_PREFIXES = [
	route(getRootPathAccount()),
	route(getRootPathCalendar()),
	'/editor',
	'/admin',
	'/secret-admin',
	route(getRootPathSignin()),
	route(getRootPathSignup()),
	route(getRootPathJoinOrg()),
	route(getRootPathOauthAuthorize()),
	route(getRootPathCliDevice()),
	'/p/'
] as const;

function normalizePathname(path: string): string {
	const trimmed = path.trim();
	if (!trimmed || trimmed === '/') return '/';
	try {
		if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
			return new URL(trimmed).pathname || '/';
		}
	} catch {
		return '/';
	}
	const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
	return withLeading.replace(/\/+$/, '') || '/';
}

/** Paths agents may open via WebMCP `navigate_to_page` (marketing hubs + home; not auth/workspace). */
export function isPublicWebMcpNavigablePath(path: string): boolean {
	const pathname = normalizePathname(path);
	if (pathname === '/') return true;
	for (const denied of DENIED_PREFIXES) {
		if (pathname === denied || pathname.startsWith(`${denied}/`)) {
			return false;
		}
	}
	return isHostedMarketingPath(pathname);
}

export function normalizePublicWebMcpNavigateTarget(path: string): string | null {
	const pathname = normalizePathname(path);
	if (!isPublicWebMcpNavigablePath(pathname)) return null;
	return pathname;
}