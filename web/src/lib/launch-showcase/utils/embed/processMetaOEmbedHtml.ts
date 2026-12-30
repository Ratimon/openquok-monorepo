/** Strip loader scripts from oEmbed HTML; Svelte `{@html}` will not run them. */
export function splitMetaOEmbedHtml(html: string): { markup: string; scriptSrcs: string[] } {
	const scriptSrcs: string[] = [];
	const markup = html.replace(
		/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
		(_match, src: string) => {
			const normalized = src.trim().startsWith('//') ? `https:${src.trim()}` : src.trim();
			if (normalized) scriptSrcs.push(normalized);
			return '';
		}
	);
	return { markup: markup.trim(), scriptSrcs };
}

function loadScriptOnce(src: string): Promise<void> {
	if (typeof document === 'undefined') return Promise.resolve();
	const existing = document.querySelector(`script[data-openquok-embed-src="${CSS.escape(src)}"]`);
	if (existing) return Promise.resolve();

	return new Promise((resolve, reject) => {
		const el = document.createElement('script');
		el.async = true;
		el.src = src;
		el.dataset.openquokEmbedSrc = src;
		el.onload = () => resolve();
		el.onerror = () => reject(new Error(`Failed to load embed script: ${src}`));
		document.head.append(el);
	});
}

declare global {
	interface Window {
		instgrm?: { Embeds?: { process?: () => void } };
		FB?: { XFBML?: { parse?: (node?: HTMLElement) => void } };
	}
}

/** Re-process Meta blockquote embeds after markup is in the DOM. */
export async function activateMetaOEmbedMarkup(
	root: HTMLElement,
	scriptSrcs: string[]
): Promise<void> {
	if (typeof document === 'undefined') return;
	const unique = [...new Set(scriptSrcs)];
	await Promise.all(unique.map((src) => loadScriptOnce(src).catch(() => undefined)));
	window.instgrm?.Embeds?.process?.();
	window.FB?.XFBML?.parse?.(root);
}