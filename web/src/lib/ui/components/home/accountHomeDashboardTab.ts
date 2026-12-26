export type AccountHomeDashboardTab = 'channels' | 'posts' | 'feed' | 'auto-submit';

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
	if (tabParam === 'channels' || tabParam === 'posts' || tabParam === 'feed') {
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