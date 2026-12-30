import type { LaunchShowcaseChartPostViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
import {
	type ParsedSocialPostUrl,
	type ShowcasePostPlatform,
} from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

export function chartPostFromProductPost(
	post: LaunchShowcaseProductPostViewModel
): LaunchShowcaseChartPostViewModel {
	return {
		platform: post.platform,
		title: post.title,
		caption: post.caption,
		postUrl: post.postUrl,
		mediaKind: post.mediaKind,
		previewImageUrl: post.previewImageUrl?.trim() || null,
	};
}

/** Preview before step 4 persists a showcase row (caption is the pasted post URL until import). */
export function chartPostFromWizardPostUrl(
	postUrl: string,
	parsed: ParsedSocialPostUrl | null
): LaunchShowcaseChartPostViewModel {
	const trimmed = postUrl.trim();
	const platform: ShowcasePostPlatform = parsed?.platform ?? 'x';
	return {
		platform,
		title: null,
		caption: trimmed,
		postUrl: trimmed,
		mediaKind: 'text',
		previewImageUrl: null,
	};
}

export type OwnedPostPreviewForSubmit = {
	platform: ShowcasePostPlatform;
	title: string | null;
	caption: string;
	postUrl: string;
	mediaKind: LaunchShowcaseChartPostViewModel['mediaKind'];
	previewImageUrl?: string | null;
	previewImageSourceUrl?: string | null;
};

export function chartPostFromOwnedPostPreview(
	preview: OwnedPostPreviewForSubmit
): LaunchShowcaseChartPostViewModel {
	const previewImageUrl = preview.previewImageUrl?.trim() || null;
	const previewImageSourceUrl = preview.previewImageSourceUrl?.trim() || null;
	return {
		platform: preview.platform,
		title: preview.title,
		caption: preview.caption,
		postUrl: preview.postUrl,
		mediaKind: preview.mediaKind,
		previewImageUrl,
		previewImageSourceUrl: previewImageUrl ? null : previewImageSourceUrl,
	};
}

/** True when the card still shows a URL instead of imported caption text. */
export function isSubmitWizardLeadPostCaptionUnresolved(
	postUrl: string,
	leadPost: LaunchShowcaseChartPostViewModel | null | undefined
): boolean {
	const url = postUrl.trim();
	if (!url || !leadPost) return false;
	const caption = leadPost.caption?.trim() ?? '';
	if (!caption) return true;
	if (caption === url) return true;
	return /^https?:\/\//i.test(caption);
}