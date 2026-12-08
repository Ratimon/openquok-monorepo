import { parseFragment } from "parse5";

type Parse5Node = {
    nodeName: string;
    value?: string;
    attrs?: Array<{ name: string; value: string }>;
    childNodes?: Parse5Node[];
};

function textFromNode(node: Parse5Node): string {
    if (node.nodeName === "#text") return (node.value ?? "").replace(/\s+/g, " ").trim();
    return (node.childNodes ?? []).map((child) => textFromNode(child)).filter(Boolean).join(" ").trim();
}

function extractTableMatrix(table: Parse5Node): string[][] {
    const rows: string[][] = [];
    const addRow = (tr: Parse5Node) => {
        const cells: string[] = [];
        for (const cell of tr.childNodes ?? []) {
            if (cell.nodeName === "td" || cell.nodeName === "th") {
                cells.push(textFromNode(cell));
            }
        }
        if (cells.some((c) => c.length > 0)) rows.push(cells);
    };

    for (const child of table.childNodes ?? []) {
        if (child.nodeName === "tbody" || child.nodeName === "thead") {
            for (const tr of child.childNodes ?? []) {
                if (tr.nodeName === "tr") addRow(tr);
            }
        } else if (child.nodeName === "tr") {
            addRow(child);
        }
    }
    return rows;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

/** Turn a semantic table into lists X and Dev.to markdown pipelines can render. */
export function tableMatrixToListHtml(rows: string[][]): string {
    if (rows.length === 0) return "";

    const header = rows[0] ?? [];
    const bodyRows = rows.slice(1);
    if (bodyRows.length === 0) {
        return `<p>${escapeHtml(header.join(" — "))}</p>`;
    }

    const colCount = Math.max(header.length, ...bodyRows.map((r) => r.length));
    const h0 = (header[0] ?? "").trim();
    const h1 = (header[1] ?? "").trim();
    const h2 = (header[2] ?? "").trim();

    const isMatrix =
        colCount >= 3 &&
        bodyRows.every((r) => (r[0] ?? "").trim().length > 0) &&
        (h1.length > 0 || h2.length > 0) &&
        (!h0 || /converting/i.test(h1) || /not converting/i.test(h2));

    if (isMatrix) {
        const convertingLabel = h1 || "Converting";
        const notLabel = h2 || "Not converting";
        const items = bodyRows
            .map((row) => {
                const rowTitle = (row[0] ?? "").trim();
                const whenConverting = (row[1] ?? "").trim();
                const whenNot = (row[2] ?? "").trim();
                if (!rowTitle) return "";
                const parts: string[] = [];
                if (whenConverting) parts.push(`If ${convertingLabel.toLowerCase()}: "${whenConverting}"`);
                if (whenNot) parts.push(`If ${notLabel.toLowerCase()}: "${whenNot}"`);
                return `<li><p><strong>${escapeHtml(rowTitle)}</strong> — ${escapeHtml(parts.join(". "))}.</p></li>`;
            })
            .filter(Boolean);
        return `<ol>${items.join("")}</ol>`;
    }

    const headerLabels =
        header.length >= colCount && header.some((h) => h.trim())
            ? header
            : ["Column 1", "Column 2", "Column 3", "Column 4"].slice(0, colCount);

    const items = bodyRows
        .map((row) => {
            const label = (row[0] ?? "").trim();
            if (!label) return "";
            const segments: string[] = [];
            for (let i = 1; i < colCount; i += 1) {
                const val = (row[i] ?? "").trim();
                if (!val) continue;
                const head = (headerLabels[i] ?? `Column ${i + 1}`).trim();
                segments.push(`<em>${escapeHtml(head)}:</em> ${escapeHtml(val)}`);
            }
            const detail = segments.length ? ` — ${segments.join(" — ")}` : "";
            return `<li><p><strong>${escapeHtml(label)}</strong>${detail}</p></li>`;
        })
        .filter(Boolean);

    return items.length ? `<ul>${items.join("")}</ul>` : "";
}

function tableHtmlToListHtml(tableHtml: string): string {
    const fragment = parseFragment(tableHtml) as Parse5Node;
    const table =
        (fragment.childNodes ?? []).find((n) => n.nodeName === "table") ?? fragment.childNodes?.[0];
    if (!table || table.nodeName !== "table") return tableHtml;
    return tableMatrixToListHtml(extractTableMatrix(table));
}

function replaceBlockquotesForRichTargets(html: string): string {
    return html.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner: string) => {
        const text = inner
            .replace(/<\/?p[^>]*>/gi, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        if (!text) return "";
        return `<p><em>${escapeHtml(text)}</em></p>`;
    });
}

/** Strip tables (and optional blockquotes for X) before provider-specific conversion. */
export function normalizeComposerHtmlForPublish(
    html: string,
    options?: { blockquotesAsEmphasis?: boolean }
): string {
    const raw = typeof html === "string" ? html : "";
    if (!raw.trim()) return raw;

    let out = raw.replace(/<table\b[\s\S]*?<\/table>/gi, (match) => tableHtmlToListHtml(match));
    if (options?.blockquotesAsEmphasis) {
        out = replaceBlockquotesForRichTargets(out);
    }
    return out;
}

/** X articles: tables → lists, blockquotes → italic paragraphs. */
export function normalizeComposerHtmlForXArticle(html: string): string {
    return normalizeComposerHtmlForPublish(html, { blockquotesAsEmphasis: true });
}