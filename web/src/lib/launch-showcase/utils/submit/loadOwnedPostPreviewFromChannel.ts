import type { LaunchShowcaseChartPostViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import type { LaunchShowcaseOwnedPostPreviewViewModel } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

import {
	chartPostFromOwnedPostPreview,
	isSubmitWizardLeadPostCaptionUnresolved
} from '$lib/launch-showcase/utils/submit/buildSubmitWizardOwnListingLeadPost';
import { submitWizardLeadPostMissingPreviewImageFields } from '$lib/launch-showcase/utils/submit/submitWizardLeadPostPreviewImage';

export type OwnedPostPreviewFetchResult =
	| {
			ok: true;
			leadPost: LaunchShowcaseChartPostViewModel;
			missingPreviewImage: boolean;
	  }
	| { ok: false; error: string };

export async function loadOwnedPostPreviewFromChannel(params: {
	postUrl: string;
	integrationId: string;
	organizationId: string;
	previewOwnedPostForSubmit: (input: {
		organizationId: string;
		postUrl: string;
		integrationId: string;
	}) => Promise<
		| { ok: true; preview: LaunchShowcaseOwnedPostPreviewViewModel }
		| { ok: false; error: string }
	>;
}): Promise<OwnedPostPreviewFetchResult> {
	const postUrl = params.postUrl.trim();
	const integrationId = params.integrationId.trim();
	if (!postUrl || !integrationId) {
		return { ok: false, error: 'Post URL and connected channel are required.' };
	}

	const result = await params.previewOwnedPostForSubmit({
		organizationId: params.organizationId,
		postUrl,
		integrationId
	});
	if (!result.ok) {
		return { ok: false, error: result.error };
	}

	const leadPost = chartPostFromOwnedPostPreview(result.preview);
	const caption = result.preview.caption?.trim() ?? '';
	if (!caption || isSubmitWizardLeadPostCaptionUnresolved(postUrl, leadPost)) {
		return {
			ok: false,
			error: 'Your channel connected, but we could not read caption text for this post URL.'
		};
	}

	return {
		ok: true,
		leadPost,
		missingPreviewImage: submitWizardLeadPostMissingPreviewImageFields(leadPost)
	};
}