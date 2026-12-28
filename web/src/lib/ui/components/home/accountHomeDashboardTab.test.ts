import { describe, expect, it } from 'vitest';

import {
	ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT,
	ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD,
	accountAutoSubmitTabHref,
	accountLaunchpadTabHref,
	parseAccountHomeDashboardTab
} from './accountHomeDashboardTab';

describe('parseAccountHomeDashboardTab', () => {
	it('maps auto-submit and legacy products tab queries', () => {
		expect(parseAccountHomeDashboardTab('auto-submit')).toBe(ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT);
		expect(parseAccountHomeDashboardTab('products')).toBe(ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT);
	});

	it('parses other dashboard tabs', () => {
		expect(parseAccountHomeDashboardTab('channels')).toBe('channels');
		expect(parseAccountHomeDashboardTab('launchpad')).toBe(ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD);
		expect(parseAccountHomeDashboardTab('posts')).toBe('posts');
		expect(parseAccountHomeDashboardTab('feed')).toBe('feed');
	});

	it('rejects unknown tab values', () => {
		expect(parseAccountHomeDashboardTab('billing')).toBeNull();
		expect(parseAccountHomeDashboardTab(null)).toBeNull();
	});
});

describe('accountAutoSubmitTabHref', () => {
	it('builds the auto-submit tab URL', () => {
		expect(accountAutoSubmitTabHref('/account')).toBe('/account?tab=auto-submit');
	});
});

describe('accountLaunchpadTabHref', () => {
	it('builds the launchpad tab URL', () => {
		expect(accountLaunchpadTabHref('/account')).toBe('/account?tab=launchpad');
	});
});