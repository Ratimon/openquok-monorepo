import { describe, expect, it } from 'vitest';

import {
	ACCOUNT_BILLING_TAB_CREDITS,
	ACCOUNT_BILLING_TAB_LAUNCH,
	ACCOUNT_BILLING_TAB_SOCIAL,
	accountBillingCanonicalPathSegment,
	accountBillingRequestNeedsCanonicalRedirect,
	accountBillingTabHref,
	accountBillingTabPathSegment,
	accountLaunchesLegacyRedirectPathSegment,
	isAccountBillingLaunchCheckoutReturn,
	isAccountBillingTab,
	isAccountProductsLaunchCheckoutReturn,
	isHostedLaunchCheckoutReturn,
	parseAccountBillingTab
} from '$lib/billing/account/accountBillingRoutes';

describe('accountBillingRoutes', () => {
	it('isAccountBillingTab accepts known tabs only', () => {
		expect(isAccountBillingTab('social')).toBe(true);
		expect(isAccountBillingTab('all')).toBe(false);
		expect(isAccountBillingTab('nope')).toBe(false);
		expect(isAccountBillingTab(null)).toBe(false);
	});

	it('parseAccountBillingTab reads tab query and defaults to social', () => {
		expect(parseAccountBillingTab(new URLSearchParams('tab=launch'))).toBe(ACCOUNT_BILLING_TAB_LAUNCH);
		expect(parseAccountBillingTab(new URLSearchParams('tab=credits'))).toBe(ACCOUNT_BILLING_TAB_CREDITS);
		expect(parseAccountBillingTab(new URLSearchParams(''))).toBe(ACCOUNT_BILLING_TAB_SOCIAL);
		expect(parseAccountBillingTab(new URLSearchParams('tab=all'))).toBe(ACCOUNT_BILLING_TAB_SOCIAL);
		expect(parseAccountBillingTab(new URLSearchParams('intent=scheduler'))).toBe(
			ACCOUNT_BILLING_TAB_SOCIAL
		);
	});

	it('accountBillingRequestNeedsCanonicalRedirect flags legacy and redundant query params', () => {
		expect(accountBillingRequestNeedsCanonicalRedirect(new URLSearchParams(''))).toBe(false);
		expect(accountBillingRequestNeedsCanonicalRedirect(new URLSearchParams('tab=launch'))).toBe(false);
		expect(accountBillingRequestNeedsCanonicalRedirect(new URLSearchParams('tab=credits'))).toBe(false);
		expect(accountBillingRequestNeedsCanonicalRedirect(new URLSearchParams('tab=social'))).toBe(true);
		expect(accountBillingRequestNeedsCanonicalRedirect(new URLSearchParams('tab=all'))).toBe(true);
		expect(accountBillingRequestNeedsCanonicalRedirect(new URLSearchParams('intent=scheduler'))).toBe(
			true
		);
		expect(
			accountBillingRequestNeedsCanonicalRedirect(
				new URLSearchParams('tab=credits&intent=scheduler')
			)
		).toBe(true);
	});

	it('accountBillingCanonicalPathSegment normalizes legacy social aliases', () => {
		expect(accountBillingCanonicalPathSegment(new URLSearchParams('tab=all'))).toBe('account/billing');
		expect(accountBillingCanonicalPathSegment(new URLSearchParams('intent=scheduler'))).toBe(
			'account/billing'
		);
		expect(
			accountBillingCanonicalPathSegment(
				new URLSearchParams('tab=credits&intent=scheduler&checkout=abc')
			)
		).toBe('account/billing?tab=credits&checkout=abc');
	});

	it('accountBillingTabPathSegment omits tab for social default', () => {
		expect(accountBillingTabPathSegment(ACCOUNT_BILLING_TAB_SOCIAL)).toBe('account/billing');
		expect(accountBillingTabPathSegment(ACCOUNT_BILLING_TAB_LAUNCH)).toBe('account/billing?tab=launch');
	});

	it('accountBillingTabHref normalizes with route()', () => {
		expect(accountBillingTabHref(ACCOUNT_BILLING_TAB_LAUNCH)).toBe('/account/billing?tab=launch');
		expect(accountBillingTabHref(ACCOUNT_BILLING_TAB_SOCIAL)).toBe('/account/billing');
	});

	it('accountLaunchesLegacyRedirectPathSegment sends entryId to products hub', () => {
		expect(
			accountLaunchesLegacyRedirectPathSegment(
				new URLSearchParams('checkout=abc&entryId=entry-1&foo=bar')
			)
		).toBe('account/products?checkout=abc&entryId=entry-1');
		expect(
			accountLaunchesLegacyRedirectPathSegment(new URLSearchParams('checkout=abc'))
		).toBe('account/billing?tab=launch&checkout=abc');
	});

	it('isAccountBillingLaunchCheckoutReturn matches billing launch/credits checkout returns', () => {
		const accountBillingPath = '/account/billing';
		const base = { accountBillingPath };

		expect(
			isAccountBillingLaunchCheckoutReturn({
				...base,
				pathname: accountBillingPath,
				searchParams: new URLSearchParams('tab=launch&checkout=c1')
			})
		).toBe(true);
		expect(
			isAccountBillingLaunchCheckoutReturn({
				...base,
				pathname: accountBillingPath,
				searchParams: new URLSearchParams('tab=credits&checkout=c1')
			})
		).toBe(true);
		expect(
			isAccountBillingLaunchCheckoutReturn({
				...base,
				pathname: accountBillingPath,
				searchParams: new URLSearchParams('checkout=c1')
			})
		).toBe(false);
		expect(
			isAccountBillingLaunchCheckoutReturn({
				...base,
				pathname: accountBillingPath,
				searchParams: new URLSearchParams('tab=social&checkout=c1')
			})
		).toBe(false);
		expect(
			isAccountBillingLaunchCheckoutReturn({
				...base,
				pathname: '/account/launches',
				searchParams: new URLSearchParams('checkout=c1')
			})
		).toBe(false);
	});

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