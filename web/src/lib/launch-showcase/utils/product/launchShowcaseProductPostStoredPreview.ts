/** Whether the product page may show a persisted showcase preview (R2) for this post. */
export function launchShowcaseProductPostHasStoredPreview(post: {
	mediaKind: string;
	previewImageUrl: string | null | undefined;
}): boolean {
	const url = post.previewImageUrl?.trim();
	if (!url) return false;
	return post.mediaKind === 'image' || post.mediaKind === 'video';
}