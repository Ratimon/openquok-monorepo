import { isAccountBillingLaunchCheckoutReturn } from '$lib/billing/constants/accountBillingTabs';
import { accountProductsBasePathSegment } from '$lib/billing/constants/accountProductsPaths';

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

export { accountProductsBasePathSegment };