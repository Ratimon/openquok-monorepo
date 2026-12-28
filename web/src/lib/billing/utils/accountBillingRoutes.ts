import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected/getRootPathProtectedArea';
import { route } from '$lib/utils/path';

export function accountProductsBasePathSegment(): string {
	return `${getRootPathAccount()}/${getRootPathProducts()}`;
}

export type AccountProductsHrefOptions = {
	query?: Record<string, string | undefined>;
};

/** Path segment for `/account/products` with optional query keys. */
export function accountProductsPathSegment(options?: AccountProductsHrefOptions): string {
	const params = new URLSearchParams();
	if (options?.query) {
		for (const [key, value] of Object.entries(options.query)) {
			if (value !== undefined && value !== '') params.set(key, value);
		}
	}
	const qs = params.toString();
	return qs ? `${accountProductsBasePathSegment()}?${qs}` : accountProductsBasePathSegment();
}

export function accountProductsHref(options?: AccountProductsHrefOptions): string {
	return route(accountProductsPathSegment(options));
}

/** Strip `checkout` from products URL while keeping `entryId`. */
export function accountProductsHrefWithoutCheckout(entryId?: string): string {
	const id = entryId?.trim();
	return accountProductsHref({
		query: id ? { entryId: id } : undefined
	});
}

/** Active product tab on `/account/billing` (separate from public pricing product lines). */
export type AccountBillingTab = 'social' | 'launch' | 'credits';

export const ACCOUNT_BILLING_TAB_SOCIAL = 'social';
export const ACCOUNT_BILLING_TAB_LAUNCH = 'launch';
export const ACCOUNT_BILLING_TAB_CREDITS = 'credits';

export const ACCOUNT_BILLING_QUERY_PARAM_TAB = 'tab';

const ACCOUNT_BILLING_TABS: readonly AccountBillingTab[] = [
	ACCOUNT_BILLING_TAB_SOCIAL,
	ACCOUNT_BILLING_TAB_LAUNCH,
	ACCOUNT_BILLING_TAB_CREDITS
] as const;

export function isAccountBillingTab(value: string | null): value is AccountBillingTab {
	return value !== null && (ACCOUNT_BILLING_TABS as readonly string[]).includes(value);
}

/** Resolve the billing hub tab from `?tab=` (`launch` / `credits` only; default `social`). */
export function parseAccountBillingTab(searchParams: URLSearchParams): AccountBillingTab {
	const tabParam = searchParams.get(ACCOUNT_BILLING_QUERY_PARAM_TAB);
	if (tabParam === ACCOUNT_BILLING_TAB_LAUNCH || tabParam === ACCOUNT_BILLING_TAB_CREDITS) {
		return tabParam;
	}
	return ACCOUNT_BILLING_TAB_SOCIAL;
}

function accountBillingCheckoutQuery(
	searchParams: URLSearchParams
): AccountBillingTabHrefOptions['query'] {
	return {
		checkout: searchParams.get('checkout') ?? undefined,
		entryId: searchParams.get('entryId')?.trim() || undefined
	};
}

/** Canonical path segment for `/account/billing` (drops legacy `intent`, `tab=all`, redundant `tab=social`). */
export function accountBillingCanonicalPathSegment(searchParams: URLSearchParams): string {
	return accountBillingTabPathSegment(parseAccountBillingTab(searchParams), {
		query: accountBillingCheckoutQuery(searchParams)
	});
}

/** True when the request URL should 308/replaceState to {@link accountBillingCanonicalPathSegment}. */
export function accountBillingRequestNeedsCanonicalRedirect(searchParams: URLSearchParams): boolean {
	if (searchParams.has('intent')) return true;
	const tabParam = searchParams.get(ACCOUNT_BILLING_QUERY_PARAM_TAB);
	if (tabParam === null) return false;
	if (tabParam === ACCOUNT_BILLING_TAB_SOCIAL || tabParam === 'all') return true;
	if (tabParam === ACCOUNT_BILLING_TAB_LAUNCH || tabParam === ACCOUNT_BILLING_TAB_CREDITS) {
		return false;
	}
	return true;
}

export function accountBillingBasePathSegment(): string {
	return `${getRootPathAccount()}/billing`;
}

export type AccountBillingTabHrefOptions = {
	/** Additional query keys (e.g. `checkout`, `entryId`). `tab` comes from the first argument. */
	query?: Record<string, string | undefined>;
};

/**
 * Path segment (no leading slash) for `/account/billing` — pass through {@link route} / {@link url}.
 * Omits `tab` when the resolved tab is the default (`social`).
 */
export function accountBillingTabPathSegment(
	tab: AccountBillingTab = ACCOUNT_BILLING_TAB_SOCIAL,
	options?: AccountBillingTabHrefOptions
): string {
	const params = new URLSearchParams();
	if (tab !== ACCOUNT_BILLING_TAB_SOCIAL) {
		params.set(ACCOUNT_BILLING_QUERY_PARAM_TAB, tab);
	}
	if (options?.query) {
		for (const [key, value] of Object.entries(options.query)) {
			if (value !== undefined && value !== '') params.set(key, value);
		}
	}
	const qs = params.toString();
	return qs ? `${accountBillingBasePathSegment()}?${qs}` : accountBillingBasePathSegment();
}

/** Normalized app path (`/account/billing…`) for billing hub CTAs. */
export function accountBillingTabHref(
	tab: AccountBillingTab = ACCOUNT_BILLING_TAB_SOCIAL,
	options?: AccountBillingTabHrefOptions
): string {
	return route(accountBillingTabPathSegment(tab, options));
}

/** Legacy `/account/launches` path segment — `hooks.server` redirects to products or billing. */
export const LEGACY_ACCOUNT_LAUNCHES_PATH_SEGMENT = `${getRootPathAccount()}/launches`;

/** Map legacy `/account/launches` query (`checkout`, `entryId`) to products or launch billing tab. */
export function accountLaunchesLegacyRedirectPathSegment(searchParams: URLSearchParams): string {
	const entryId = searchParams.get('entryId')?.trim();
	const checkout = searchParams.get('checkout') ?? undefined;
	if (entryId) {
		return accountProductsPathSegment({
			query: { ...(checkout ? { checkout } : {}), entryId }
		});
	}
	const query: Record<string, string | undefined> = {};
	if (checkout) query.checkout = checkout;
	return accountBillingTabPathSegment(ACCOUNT_BILLING_TAB_LAUNCH, { query });
}

/**
 * Whether the first-billing gate should bypass for a hosted launch checkout return
 * (`?checkout=` on billing launch or credits tabs).
 */
export function isAccountBillingLaunchCheckoutReturn(params: {
	pathname: string;
	searchParams: URLSearchParams;
	accountBillingPath: string;
}): boolean {
	const checkout = params.searchParams.get('checkout');
	if (!checkout) return false;
	if (params.pathname !== params.accountBillingPath) return false;
	const tab = parseAccountBillingTab(params.searchParams);
	return tab === ACCOUNT_BILLING_TAB_LAUNCH || tab === ACCOUNT_BILLING_TAB_CREDITS;
}

/**
 * Stripe success return for one-time Standard/Premium launch checkout (`?checkout=` + `entryId`).
 */
export function isAccountProductsLaunchCheckoutReturn(params: {
	pathname: string;
	searchParams: URLSearchParams;
	accountProductsPath: string;
}): boolean {
	const checkout = params.searchParams.get('checkout');
	const entryId = params.searchParams.get('entryId')?.trim();
	if (!checkout || !entryId) return false;
	return params.pathname === params.accountProductsPath;
}

/**
 * Hosted launch/credits checkout return — billing hub or products (listing launch).
 * Used for billing-gate bypass and to skip scheduler checkout handling in layout.
 */
export function isHostedLaunchCheckoutReturn(params: {
	pathname: string;
	searchParams: URLSearchParams;
	accountBillingPath: string;
	accountProductsPath: string;
}): boolean {
	if (
		isAccountProductsLaunchCheckoutReturn({
			pathname: params.pathname,
			searchParams: params.searchParams,
			accountProductsPath: params.accountProductsPath
		})
	) {
		return true;
	}
	return isAccountBillingLaunchCheckoutReturn({
		pathname: params.pathname,
		searchParams: params.searchParams,
		accountBillingPath: params.accountBillingPath
	});
}