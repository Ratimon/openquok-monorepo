import { parseSocialPostUrl } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';
import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';
import {
	writeSubmitWizardDraftCheckpoint,
	type SubmitWizardDraftCheckpoint
} from '$lib/launch-showcase/utils/submit/submitWizardDraftStorage';

export type BuildSubmitWizardCheckpointParams = {
	organizationId: string;
	step: number;
	postUrlInput: string;
	selectedIntegrationId: string;
	listingSlug: string;
	launchSku: LaunchShowcaseSku;
	selectedProfileId: string;
	profileSourceMode: 'existing' | 'new' | null;
};

export function buildSubmitWizardDraftCheckpoint(
	params: BuildSubmitWizardCheckpointParams
): SubmitWizardDraftCheckpoint {
	return {
		organizationId: params.organizationId,
		step: params.step,
		postUrlInput: params.postUrlInput,
		selectedIntegrationId: params.selectedIntegrationId,
		...(params.listingSlug.trim() ? { listingSlug: params.listingSlug.trim() } : {}),
		launchSku: params.launchSku,
		...(params.selectedProfileId ? { selectedProfileId: params.selectedProfileId } : {}),
		profileSourceMode: params.profileSourceMode,
		savedAt: new Date().toISOString()
	};
}

export type SubmitWizardCheckpointApplyHandlers = {
	getPostUrlInput: () => string;
	setPostUrlInput: (value: string) => void;
	setParsedPost: (value: ReturnType<typeof parseSocialPostUrl>) => void;
	getSelectedIntegrationId: () => string;
	setSelectedIntegrationId: (value: string) => void;
	setIntegrationIdsOnPresenter: (ids: string[]) => void;
	setStep?: (step: number) => void;
	setListingSlug?: (slug: string) => void;
	setLaunchSku?: (sku: LaunchShowcaseSku) => void;
	applyExistingProfileId?: (profileId: string) => void;
	setProfileSourceMode?: (mode: 'existing' | 'new' | null) => void;
	syncPostUrlToPresenter: () => void;
};

export function applySubmitWizardCheckpointFields(
	checkpoint: SubmitWizardDraftCheckpoint,
	options: { restoreStep: boolean; entryId?: string | null },
	handlers: SubmitWizardCheckpointApplyHandlers
): void {
	if (options.entryId && checkpoint.entryId && checkpoint.entryId !== options.entryId) {
		return;
	}
	if (!handlers.getPostUrlInput().trim() && checkpoint.postUrlInput.trim()) {
		handlers.setPostUrlInput(checkpoint.postUrlInput);
		handlers.setParsedPost(parseSocialPostUrl(checkpoint.postUrlInput));
		handlers.syncPostUrlToPresenter();
	}
	if (!handlers.getSelectedIntegrationId().trim() && checkpoint.selectedIntegrationId.trim()) {
		handlers.setSelectedIntegrationId(checkpoint.selectedIntegrationId);
		handlers.setIntegrationIdsOnPresenter([checkpoint.selectedIntegrationId]);
	}
	if (!options.restoreStep) return;

	handlers.setPostUrlInput(checkpoint.postUrlInput);
	handlers.setParsedPost(parseSocialPostUrl(checkpoint.postUrlInput));
	checkpoint.listingSlug && handlers.setListingSlug?.(checkpoint.listingSlug);
	checkpoint.launchSku && handlers.setLaunchSku?.(checkpoint.launchSku);
	handlers.setStep?.(checkpoint.step);
	handlers.syncPostUrlToPresenter();

	if (checkpoint.selectedProfileId) {
		handlers.applyExistingProfileId?.(checkpoint.selectedProfileId);
	} else if (checkpoint.profileSourceMode === 'new') {
		handlers.setProfileSourceMode?.('new');
	}

	if (checkpoint.selectedIntegrationId) {
		handlers.setSelectedIntegrationId(checkpoint.selectedIntegrationId);
		handlers.setIntegrationIdsOnPresenter([checkpoint.selectedIntegrationId]);
	}
}

export function persistSubmitWizardCheckpointForWorkspaceEntry(
	entryId: string,
	checkpoint: SubmitWizardDraftCheckpoint,
	totalSteps: number
): void {
	writeSubmitWizardDraftCheckpoint({
		...checkpoint,
		entryId,
		step: totalSteps,
		savedAt: new Date().toISOString()
	});
}