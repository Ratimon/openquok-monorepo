import { stripComposerBodyForEditor } from '$lib/posts/utils/composer/stripBodyForEditor';

/** Sanitize composer HTML (including inline images) for X article preview `{@html}` blocks. */
export function renderXArticlePreviewBodyHtml(html: string): string {
	const trimmed = html.trim();
	if (!trimmed) return '';
	return stripComposerBodyForEditor('html', trimmed, { trim: false, inlineImages: true });
}