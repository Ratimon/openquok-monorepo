export type AccountHomeDashboardTab = 'channels' | 'launchpad' | 'posts' | 'feed' | 'auto-submit';

/** Shared panel title typography on My Dashboard tab content. */
export const ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS =
	'text-xl font-bold text-base-content';

/** Query value for Launchpad listings and workspace launch wallet on My Dashboard. */
export const ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD = 'launchpad' as const;

/** Query value for the My Dashboard business-profile / directory auto-submit tab. */
export const ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT = 'auto-submit' as const;

const LEGACY_AUTO_SUBMIT_TAB_QUERY = 'products';

export function parseAccountHomeDashboardTab(
	tabParam: string | null | undefined
): AccountHomeDashboardTab | null {
	if (!tabParam) return null;
	if (tabParam === LEGACY_AUTO_SUBMIT_TAB_QUERY || tabParam === ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT) {
		return ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT;
	}
	if (
		tabParam === 'channels' ||
		tabParam === ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD ||
		tabParam === 'posts' ||
		tabParam === 'feed'
	) {
		return tabParam;
	}
	return null;
}

export function isLegacyAutoSubmitTabQuery(tabParam: string | null | undefined): boolean {
	return tabParam === LEGACY_AUTO_SUBMIT_TAB_QUERY;
}

/** Deep link to My Dashboard → Auto-submit (business profiles). */
export function accountAutoSubmitTabHref(accountBasePath: string): string {
	return `${accountBasePath}?tab=${ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT}`;
}

/** Deep link to My Dashboard → Launchpad (listings + credits). */
export function accountLaunchpadTabHref(accountBasePath: string): string {
	return `${accountBasePath}?tab=${ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD}`;
}