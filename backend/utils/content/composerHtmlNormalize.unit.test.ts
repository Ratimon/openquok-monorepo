import {
    normalizeComposerHtmlForXArticle,
    tableMatrixToListHtml,
} from "./composerHtmlNormalize.js";
import { stripComposerBodyForEditor } from "./stripComposerBodyForEditor.js";

describe("tableMatrixToListHtml", () => {
    it("formats matrix tables as numbered if/then lists", () => {
        const html = tableMatrixToListHtml([
            ["", "Converting", "Not converting"],
            ["High views", "Draft three variations this week", "Keep hook; rework CTA"],
            ["Low views", "Keep angle; test three hooks", "Kill; log in Failures"],
        ]);
        expect(html).toContain("<ol>");
        expect(html).toContain("High views");
        expect(html).toContain("If converting");
        expect(html).toContain("If not converting");
    });

    it("formats layer tables as bullet lists with column labels", () => {
        const html = tableMatrixToListHtml([
            ["Layer", "Job", "How it connects"],
            ["Grok Bot", "Trends", "You message the Bot"],
        ]);
        expect(html).toContain("<ul>");
        expect(html).toContain("Grok Bot");
        expect(html).toContain("Job:");
    });
});

describe("normalizeComposerHtmlForXArticle", () => {
    it("converts blockquotes to emphasized paragraphs", () => {
        const out = normalizeComposerHtmlForXArticle("<blockquote><p>Set up Obsidian</p></blockquote>");
        expect(out).toContain("<em>Set up Obsidian</em>");
        expect(out).not.toContain("blockquote");
    });
});

describe("stripComposerBodyForEditor markdown tables", () => {
    it("turns blog HTML tables into markdown lists", () => {
        const html = `<table><tbody><tr><th></th><th>Converting</th><th>Not converting</th></tr><tr><td>High views</td><td>Draft three</td><td>Keep hook</td></tr></tbody></table>`;
        const md = stripComposerBodyForEditor("markdown", html);
        expect(md).toMatch(/1\.\s+High views/);
        expect(md).toMatch(/If converting/i);
    });
});