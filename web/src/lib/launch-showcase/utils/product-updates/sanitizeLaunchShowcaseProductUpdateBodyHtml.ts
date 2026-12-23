import { stripInlineImagesFromRichHtml } from '$lib/utils/stripInlineImagesFromRichHtml';
import { stripLinksFromRichHtml } from '$lib/utils/stripLinksFromRichHtml';

/** Persisted product update HTML: no anchors or inline images (including HTML-source paste). */
export function sanitizeLaunchShowcaseProductUpdateBodyHtml(html: string): string {
	return stripLinksFromRichHtml(stripInlineImagesFromRichHtml(html));
}