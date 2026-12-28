import { describe, expect, it } from 'vitest';

import {
	isAccountProductsLaunchCheckoutReturn,
	isHostedLaunchCheckoutReturn
} from '$lib/billing/constants/accountProductsCheckoutReturn';

describe('accountProductsCheckoutReturn', () => {
	const accountBillingPath = '/account/billing';
	const accountProductsPath = '/account/products';
	const hostedBase = { accountBillingPath, accountProductsPath };

	it('isAccountProductsLaunchCheckoutReturn requires checkout and entryId on products path', () => {
		expect(
			isAccountProductsLaunchCheckoutReturn({
				accountProductsPath,
				pathname: accountProductsPath,
				searchParams: new URLSearchParams('checkout=c1&entryId=e1')
			})
		).toBe(true);
		expect(
			isAccountProductsLaunchCheckoutReturn({
				accountProductsPath,
				pathname: accountProductsPath,
				searchParams: new URLSearchParams('checkout=c1')
			})
		).toBe(false);
		expect(
			isAccountProductsLaunchCheckoutReturn({
				accountProductsPath,
				pathname: accountBillingPath,
				searchParams: new URLSearchParams('checkout=c1&entryId=e1')
			})
		).toBe(false);
	});

	it('isHostedLaunchCheckoutReturn includes products listing and billing credits returns', () => {
		expect(
			isHostedLaunchCheckoutReturn({
				...hostedBase,
				pathname: accountProductsPath,
				searchParams: new URLSearchParams('checkout=c1&entryId=e1')
			})
		).toBe(true);
		expect(
			isHostedLaunchCheckoutReturn({
				...hostedBase,
				pathname: accountBillingPath,
				searchParams: new URLSearchParams('tab=credits&checkout=c1')
			})
		).toBe(true);
		expect(
			isHostedLaunchCheckoutReturn({
				...hostedBase,
				pathname: accountBillingPath,
				searchParams: new URLSearchParams('tab=social&checkout=c1')
			})
		).toBe(false);
	});
});