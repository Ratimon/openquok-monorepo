import type { Cookies } from '@sveltejs/kit';

import { getApiBaseUrl } from '$lib/config/constants/apiBaseUrl';

type ResolveSsrAccessTokenParams = {
	cookies: Cookies;
	fetch: typeof globalThis.fetch;
};

/**
 * Supabase access JWT for SSR API calls. The browser keeps access in memory/localStorage;
 * only the httpOnly `refreshToken` cookie is available on the server after sign-in.
 */
export async function resolveSsrAccessToken({
	cookies,
	fetch
}: ResolveSsrAccessTokenParams): Promise<string | null> {
	const cookieAccess = cookies.get('access_token')?.trim();
	if (cookieAccess) return cookieAccess;

	const refreshCookie = cookies.get('refreshToken');
	if (!refreshCookie) return null;

	const refreshUrl = `${getApiBaseUrl()}/api/v1/auth/refresh`;
	try {
		const res = await fetch(refreshUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
			credentials: 'include',
			body: '{}'
		});
		if (!res.ok) return null;

		for (const header of res.headers.getSetCookie?.() ?? []) {
			const parts = header.split(';')[0]?.trim();
			if (!parts) continue;
			const eq = parts.indexOf('=');
			if (eq <= 0) continue;
			const name = parts.slice(0, eq).trim();
			const value = parts.slice(eq + 1).trim();
			if (name === 'refreshToken') {
				cookies.set('refreshToken', value, { path: '/' });
			}
		}

		const body = (await res.json()) as {
			success?: boolean;
			data?: { accessToken?: string };
		};
		const token = body?.data?.accessToken?.trim();
		return token || null;
	} catch {
		return null;
	}
}