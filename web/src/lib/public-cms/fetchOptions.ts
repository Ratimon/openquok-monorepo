import type { ApiRequestOptions } from '$lib/core/HttpGateway';

export type PublicCmsServerFetchOptions = {
	fetch?: typeof globalThis.fetch;
	/**
	 * When true, forward session cookies on SSR/API fetches so rate limits use `sessionLimiter`
	 * instead of the anonymous `publicRead` IP bucket (same public CMS paths).
	 */
	forwardSessionCredentials?: boolean;
	/** HttpOnly `access_token` cookie on SSR — backend optional-auth reads `Authorization: Bearer`. */
	accessToken?: string;
};

/** `fetch` only (legacy) or structured SSR options. */
export type PublicCmsFetchInput = typeof globalThis.fetch | PublicCmsServerFetchOptions;

function resolvePublicCmsFetchInput(
	input?: PublicCmsFetchInput
): PublicCmsServerFetchOptions {
	if (typeof input === 'function') {
		return { fetch: input };
	}
	return input ?? {};
}

/**
 * Options for anonymous public CMS API reads during SSR.
 * Pairs with backend `Cache-Control` on `/company/*`, `/blog-system/*`, `/listings/*`, etc.
 *
 * Editor-managed **detail** reads (post/listing/stack/site by slug, blog comments) use
 * {@link publicCmsEditorManagedDetailRequestOptions} (`cache: 'no-store'`) so SvelteKit does not
 * reuse stale JSON when the API is `private, no-cache`. HTML document headers are separate — see
 * `applyPublicHtmlCacheHeadersForPathname` and cache-design → Public CMS HTTP cache layers.
 */
export function publicCmsServerRequestOptions(
	input?: PublicCmsFetchInput
): Pick<ApiRequestOptions, 'withCredentials' | 'cache' | 'fetch' | 'headers'> {
	const { fetch, forwardSessionCredentials, accessToken } = resolvePublicCmsFetchInput(input);
	const token = accessToken?.trim();
	return {
		withCredentials: forwardSessionCredentials === true,
		cache: 'default',
		...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
		...(fetch ? { fetch } : {})
	};
}

/** SSR fetch options for editor-managed public detail endpoints (no-store + anonymous). */
export function publicCmsEditorManagedDetailRequestOptions(
	input?: PublicCmsFetchInput
): Pick<ApiRequestOptions, 'withCredentials' | 'cache' | 'fetch'> {
	return {
		...publicCmsServerRequestOptions(input),
		cache: 'no-store'
	};
}

/** Pass from `+page.server.ts` when `cookies.get('access_token')` is set. */
export function publicCmsSsrFetch(
	fetch: typeof globalThis.fetch,
	isLoggedIn: boolean,
	accessToken?: string | null
): PublicCmsServerFetchOptions {
	return {
		fetch,
		forwardSessionCredentials: isLoggedIn,
		...(accessToken?.trim() ? { accessToken: accessToken.trim() } : {})
	};
}