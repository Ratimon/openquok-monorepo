/** Unwrap `<a>` tags and keep inner text (server-safe, no DOM). */
export function stripLinksFromRichHtml(html: string): string {
    const trimmed = html.trim();
    if (!trimmed) return html;

    let next = trimmed;
    for (let i = 0; i < 16; i++) {
        const replaced = next.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, "$1");
        if (replaced === next) break;
        next = replaced;
    }
    next = next.replace(/<a\b[^>]*\/>/gi, "");
    return next.replace(/<a\b[^>]*>/gi, "");
}