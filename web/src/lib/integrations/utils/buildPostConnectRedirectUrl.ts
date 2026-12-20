import { absoluteUrl } from '$lib/utils/path';

import {
	isIntegrationOAuthAccountHomeReturn,
	normalizeIntegrationOAuthReturnPath
} from '$lib/integrations/utils/integrationOAuthReturnStorage';

/**
 * After OAuth: account home keeps `?added=` for {@link ProtectedHomePagePresenter.handlePostConnectQuery};
 * other routes get `?channelConnected=` for caller-specific resume/toast.
 */
export function buildPostConnectRedirectUrl(
	returnPath: string,
	accountPath: string,
	providerSlug: string,
	onboarding: boolean
): string {
	const normalized = normalizeIntegrationOAuthReturnPath(returnPath, accountPath);
	if (isIntegrationOAuthAccountHomeReturn(normalized, accountPath)) {
		const qs = new URLSearchParams({ added: providerSlug });
		if (onboarding) qs.set('onboarding', 'true');
		return absoluteUrl(`${accountPath}?${qs}`);
	}
	const qIndex = normalized.indexOf('?');
	const pathname = qIndex >= 0 ? normalized.slice(0, qIndex) : normalized;
	const qs = new URLSearchParams(qIndex >= 0 ? normalized.slice(qIndex + 1) : '');
	qs.set('channelConnected', providerSlug);
	const query = qs.toString();
	return absoluteUrl(query ? `${pathname}?${query}` : pathname);
}