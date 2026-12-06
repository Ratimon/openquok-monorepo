/**
 * Optional per-channel cover/thumbnail images (X article, YouTube, Dev.to) are staged in the
 * composer until Save draft or Schedule/Publish — see {@link CreateSocialPostPresenter.flushDeferredProviderCovers}.
 */

export type DeferredProviderCoverKind =
	| 'x_article_cover'
	| 'youtube_thumbnail'
	| 'devto_main_image';

export type DeferredProviderCoverPending = {
	file: File;
	previewUrl: string;
	kind: DeferredProviderCoverKind;
};

export function deferredProviderCoverKindForIdentifier(
	identifier: string
): DeferredProviderCoverKind | null {
	const id = identifier.trim().toLowerCase();
	if (id === 'x') return 'x_article_cover';
	if (id === 'youtube') return 'youtube_thumbnail';
	if (id === 'devto') return 'devto_main_image';
	return null;
}

/** Provider-settings patch after a deferred cover uploads to workspace storage. */
export function buildProviderCoverPathPatch(
	kind: DeferredProviderCoverKind,
	path: string
): Record<string, unknown> {
	const trimmed = path.trim();
	switch (kind) {
		case 'x_article_cover':
			return { x: { articleCover: { path: trimmed } } };
		case 'youtube_thumbnail':
			return { youtube: { thumbnail: { path: trimmed } } };
		case 'devto_main_image':
			return { devto: { mainImage: { path: trimmed } } };
	}
}

export function buildProviderCoverClearPatch(
	kind: DeferredProviderCoverKind
): Record<string, unknown> {
	switch (kind) {
		case 'x_article_cover':
			return { x: { articleCover: undefined } };
		case 'youtube_thumbnail':
			return { youtube: { thumbnail: undefined } };
		case 'devto_main_image':
			return { devto: { mainImage: undefined } };
	}
}

export function revokeDeferredProviderCoverPending(pending: DeferredProviderCoverPending | undefined): void {
	if (!pending?.previewUrl) return;
	if (typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return;
	URL.revokeObjectURL(pending.previewUrl);
}

export const DEFERRED_PROVIDER_COVER_HINT =
	'Uploads to your workspace when you save a draft or schedule.';

export function createDeferredProviderCoverPending(
	kind: DeferredProviderCoverKind,
	file: File
): DeferredProviderCoverPending {
	if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
		throw new Error('Deferred cover previews require a browser environment.');
	}
	return {
		kind,
		file,
		previewUrl: URL.createObjectURL(file)
	};
}