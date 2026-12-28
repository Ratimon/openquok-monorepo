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