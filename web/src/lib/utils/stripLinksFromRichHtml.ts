/** Unwrap `<a>` tags and keep inner text (product updates and other no-link rich text surfaces). */
export function stripLinksFromRichHtml(html: string): string {
	const trimmed = html.trim();
	if (!trimmed) return html;

	if (typeof document !== 'undefined') {
		const doc = document.createElement('div');
		doc.innerHTML = trimmed;
		for (const anchor of Array.from(doc.querySelectorAll('a'))) {
			const parent = anchor.parentNode;
			if (!parent) continue;
			while (anchor.firstChild) {
				parent.insertBefore(anchor.firstChild, anchor);
			}
			anchor.remove();
		}
		let out = doc.innerHTML;
		out = out.replace(/<a\b[^>]*\/>/gi, '').replace(/<a\b[^>]*>/gi, '');
		return out;
	}

	let next = trimmed;
	for (let i = 0; i < 16; i++) {
		const replaced = next.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '$1');
		if (replaced === next) break;
		next = replaced;
	}
	next = next.replace(/<a\b[^>]*\/>/gi, '');
	// Orphan opening tags from malformed HTML-source paste.
	return next.replace(/<a\b[^>]*>/gi, '');
}