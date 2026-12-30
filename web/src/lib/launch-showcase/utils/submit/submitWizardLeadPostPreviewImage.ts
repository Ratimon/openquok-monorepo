import type { LaunchShowcaseChartPostViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';

export function submitWizardLeadPostMediaSupportsPreviewThumbnail(
	mediaKind: LaunchShowcaseChartPostViewModel['mediaKind'] | null | undefined
): boolean {
	return mediaKind === 'image' || mediaKind === 'video';
}

/** R2 or CDN thumbnail persisted on the showcase row (safe for `<img src>`). */
export function resolveSubmitWizardLeadPostPersistedPreviewUrl(
	leadPost: Pick<LaunchShowcaseChartPostViewModel, 'previewImageUrl'> | null | undefined
): string | null {
	return leadPost?.previewImageUrl?.trim() || null;
}

/** Ephemeral platform CDN URL — load only via authenticated image proxy (owner session). */
export function resolveSubmitWizardLeadPostProxiedSourceUrl(
	leadPost: Pick<LaunchShowcaseChartPostViewModel, 'previewImageSourceUrl'> | null | undefined
): string | null {
	return leadPost?.previewImageSourceUrl?.trim() || null;
}

export function submitWizardLeadPostNeedsProxiedPreviewBlob(
	leadPost: LaunchShowcaseChartPostViewModel | null | undefined
): boolean {
	if (!leadPost || !submitWizardLeadPostMediaSupportsPreviewThumbnail(leadPost.mediaKind)) {
		return false;
	}
	if (resolveSubmitWizardLeadPostPersistedPreviewUrl(leadPost)) return false;
	return Boolean(resolveSubmitWizardLeadPostProxiedSourceUrl(leadPost));
}

export function resolveSubmitWizardLeadPostPreviewDisplayUrl(
	leadPost: LaunchShowcaseChartPostViewModel | null | undefined,
	proxiedBlobObjectUrl: string | null
): string | null {
	const persisted = resolveSubmitWizardLeadPostPersistedPreviewUrl(leadPost);
	if (persisted) return persisted;
	if (proxiedBlobObjectUrl?.startsWith('blob:')) return proxiedBlobObjectUrl;
	return null;
}

export function submitWizardLeadPostShowsPreviewThumbnail(
	leadPost: LaunchShowcaseChartPostViewModel | null | undefined,
	proxiedBlobObjectUrl: string | null
): boolean {
	if (!leadPost || !submitWizardLeadPostMediaSupportsPreviewThumbnail(leadPost.mediaKind)) {
		return false;
	}
	return Boolean(resolveSubmitWizardLeadPostPreviewDisplayUrl(leadPost, proxiedBlobObjectUrl));
}

/** Persisted R2/CDN URL or ephemeral source URL from owned-post preview API. */
export function submitWizardLeadPostHasPreviewImageFields(
	leadPost: LaunchShowcaseChartPostViewModel | null | undefined
): boolean {
	if (!leadPost || !submitWizardLeadPostMediaSupportsPreviewThumbnail(leadPost.mediaKind)) {
		return false;
	}
	return Boolean(
		resolveSubmitWizardLeadPostPersistedPreviewUrl(leadPost) ||
			resolveSubmitWizardLeadPostProxiedSourceUrl(leadPost)
	);
}

/** Image/video post with no preview URLs yet (owner refresh can populate). */
export function submitWizardLeadPostMissingPreviewImageFields(
	leadPost: LaunchShowcaseChartPostViewModel | null | undefined
): boolean {
	if (!leadPost || !submitWizardLeadPostMediaSupportsPreviewThumbnail(leadPost.mediaKind)) {
		return false;
	}
	return !submitWizardLeadPostHasPreviewImageFields(leadPost);
}