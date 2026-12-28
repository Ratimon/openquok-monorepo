import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
import type { ShowcasePostPlatform } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

import { integrationMatchesExpectedPlatform } from '$lib/launch-showcase/utils/submit/submitWizardValidation';

export type SubmitWizardAutoSelectIntegrationOptions = {
	toastOnMismatch?: boolean;
	silent?: boolean;
};

export function runSubmitWizardAutoSelectIntegration(params: {
	matchingChannels: ConnectedIntegrationProgrammerModel[];
	selectedIntegrationId: string;
	expectedPlatform: ShowcasePostPlatform | null;
	applySelection: (integrationId: string, options?: { silent?: boolean }) => boolean;
	options?: SubmitWizardAutoSelectIntegrationOptions;
	onNoMatchWithOtherChannels?: () => void;
}): void {
	const matches = params.matchingChannels;
	if (matches.length === 1) {
		params.applySelection(matches[0].id, { silent: true });
		return;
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