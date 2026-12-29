import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
import {
	facebookPageIdFromPermalinkUrl,
	type ShowcasePostPlatform
} from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

export type SubmitWizardAutoSelectIntegrationOptions = {
	toastOnMismatch?: boolean;
	silent?: boolean;
};

/** When several Facebook Page channels exist, match the post URL's `id=` Page to `internalId`. */
export function pickSubmitWizardIntegrationForPostUrl(
	matchingChannels: ConnectedIntegrationProgrammerModel[],
	postUrl: string,
	selectedIntegrationId: string
): string | null {
	if (matchingChannels.length === 0) return null;
	if (matchingChannels.length === 1) return matchingChannels[0]!.id;

	const trimmedUrl = postUrl.trim();
	const urlPageId = trimmedUrl ? facebookPageIdFromPermalinkUrl(trimmedUrl) : null;
	if (urlPageId) {
		const pageChannel = matchingChannels.find(
			(row) => row.identifier === 'facebook' && row.internalId.trim() === urlPageId
		);
		if (pageChannel) return pageChannel.id;
	}

	if (selectedIntegrationId && matchingChannels.some((row) => row.id === selectedIntegrationId)) {
		return selectedIntegrationId;
	}

	return matchingChannels[0]!.id;
}

export function runSubmitWizardAutoSelectIntegration(params: {
	matchingChannels: ConnectedIntegrationProgrammerModel[];
	selectedIntegrationId: string;
	expectedPlatform: ShowcasePostPlatform | null;
	postUrl?: string;
	applySelection: (integrationId: string, options?: { silent?: boolean }) => boolean;
	options?: SubmitWizardAutoSelectIntegrationOptions;
	onNoMatchWithOtherChannels?: () => void;
}): void {
	const matches = params.matchingChannels;
	const postUrl = params.postUrl?.trim() ?? '';

	if (matches.length >= 1) {
		const picked = pickSubmitWizardIntegrationForPostUrl(
			matches,
			postUrl,
			params.selectedIntegrationId
		);
		if (picked) {
			params.applySelection(picked, { silent: true });
			return;
		}
	}

	if (params.selectedIntegrationId) {
		const stillValid = matches.some((row) => row.id === params.selectedIntegrationId);
		if (stillValid) {
			params.applySelection(params.selectedIntegrationId, { silent: true });
			return;
		}
		params.applySelection('', { silent: true });
	}
	if (params.options?.toastOnMismatch && matches.length === 0 && params.onNoMatchWithOtherChannels) {
		params.onNoMatchWithOtherChannels();
	}
}