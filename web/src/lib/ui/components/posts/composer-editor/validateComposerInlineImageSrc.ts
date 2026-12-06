/** Allowed `src` for inline images in X article bodies (published URLs only). */
export function validateComposerInlineImageSrc(src: string): string | null {
	const trimmed = (src ?? '').trim();
	if (!trimmed) return null;
	try {
		const url = new URL(trimmed);
		if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
		return url.toString();
	} catch {
		return null;
	}
}