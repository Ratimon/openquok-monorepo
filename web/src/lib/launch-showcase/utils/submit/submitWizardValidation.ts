import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
import {
	parseSocialPostUrl,
	providerIdentifierToShowcasePlatform,
	showcasePlatformLabel,
	type ShowcasePostPlatform
} from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

export type SubmitWizardShowError = (message: string) => void;

export type ParsedSubmitPost = NonNullable<ReturnType<typeof parseSocialPostUrl>>;

export function parseSubmitWizardPostUrl(
	postUrlInput: string,
	showError: SubmitWizardShowError
): ParsedSubmitPost | null {
	const url = postUrlInput.trim();
	if (!url) {
		showError('Paste a post URL from X, YouTube, Facebook, Instagram, Threads, or TikTok.');
		return null;
	}
	const parsed = parseSocialPostUrl(url);
	if (!parsed) {
		showError('That URL is not a supported post link. Use a direct post URL (not stories or profile pages).');
		return null;
	}
	return parsed;
}

export function ensureSubmitWizardPostPlatform(params: {
	postUrlInput: string;
	parsedPost: ParsedSubmitPost | null;
	showError: SubmitWizardShowError;
}): ShowcasePostPlatform | null {
	if (params.parsedPost?.platform) {
		return params.parsedPost.platform;
	}
	return parseSubmitWizardPostUrl(params.postUrlInput, params.showError)?.platform ?? null;
}

export function validateSubmitWizardStep1(
	postUrlInput: string,
	showError: SubmitWizardShowError
): ParsedSubmitPost | null {
	return parseSubmitWizardPostUrl(postUrlInput, showError);
}

export function integrationMatchesExpectedPlatform(
	integration: ConnectedIntegrationProgrammerModel,
	expectedPlatform: ShowcasePostPlatform
): boolean {
	return providerIdentifierToShowcasePlatform(integration.identifier) === expectedPlatform;
}

export function validateSubmitWizardStep2(params: {
	postUrlInput: string;
	parsedPost: ParsedSubmitPost | null;
	selectedIntegrationId: string;
	selectedIntegration: ConnectedIntegrationProgrammerModel | undefined;
	showError: SubmitWizardShowError;
}): { ok: true; platform: ShowcasePostPlatform } | { ok: false } {
	const platform = ensureSubmitWizardPostPlatform({
		postUrlInput: params.postUrlInput,
		parsedPost: params.parsedPost,
		showError: params.showError
	});
	if (!platform) {
		return { ok: false };
	}
	if (!params.selectedIntegrationId || !params.selectedIntegration) {
		params.showError(
			`Connect or select a ${showcasePlatformLabel(platform)} channel that owns this post.`
		);
		return { ok: false };
	}
	if (!integrationMatchesExpectedPlatform(params.selectedIntegration, platform)) {
		const wrongPlatform =
			providerIdentifierToShowcasePlatform(params.selectedIntegration.identifier) ?? platform;
		params.showError(
			`Wrong account type. This post needs a ${showcasePlatformLabel(platform)} connection, not ${showcasePlatformLabel(wrongPlatform)}.`
		);
		return { ok: false };
	}
	return { ok: true, platform };
}

export function validateSubmitWizardProfileComposerSave(params: {
	selectedProfileId: string;
	profileSourceMode: 'existing' | 'new' | null;
	listingBlocked: boolean;
	showError: SubmitWizardShowError;
}): boolean {
	if (!params.selectedProfileId && params.profileSourceMode !== 'new') {
		params.showError('Create a new business profile or select an existing one.');
		return false;
	}
	if (params.listingBlocked) {
		params.showError('This listing is already live. Manage it from Account → Products.');
		return false;
	}
	return true;
}