import { prepareBlogRichTextForDisplayWithoutLinks } from '$lib/blogs/utils/blogContent';
import { stripInlineImagesFromRichHtml } from '$lib/utils/stripInlineImagesFromRichHtml';

/** Public product update bodies: rich text without links or inline images (including pasted `<a>`). */
export function prepareLaunchShowcaseProductUpdateRichTextForDisplay(content: string): string {
	const trimmed = content.trim();
	if (!trimmed) return '';

	let html = prepareBlogRichTextForDisplayWithoutLinks(trimmed);
	html = stripInlineImagesFromRichHtml(html);
	return html;
}