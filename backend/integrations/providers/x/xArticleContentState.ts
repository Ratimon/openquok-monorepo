import { parseFragment } from "parse5";

import { stripComposerBodyForEditor } from "../../../utils/content/stripComposerBodyForEditor.js";
import { isAllowedXInlineImageSrc } from "./xInlineImageUrl.js";

type Parse5Node = {
    nodeName: string;
    value?: string;
    attrs?: Array<{ name: string; value: string }>;
    childNodes?: Parse5Node[];
};

function collectArticleImageSrcs(node: Parse5Node): string[] {
    if (node.nodeName === "img") {
        const src = (node.attrs ?? []).find((attr) => attr.name === "src")?.value ?? "";
        return isAllowedXInlineImageSrc(src) ? [src] : [];
    }
    return (node.childNodes ?? []).flatMap((child) => collectArticleImageSrcs(child));
}

export function listUniqueArticleImageSrcs(html: string): string[] {
    const fragment = parseFragment(html ?? "") as Parse5Node;
    const srcs = (fragment.childNodes ?? []).flatMap((node) => collectArticleImageSrcs(node));
    return [...new Set(srcs)];
}

type DraftEntity = {
    key: string;
    value: {
        type: string;
        mutability: string;
        data: Record<string, unknown>;
    };
};

type DraftBlock = {
    key: string;
    text: string;
    type: string;
    inline_style_ranges?: Array<{ offset: number; length: number; style: string }>;
    entity_ranges?: Array<{ offset: number; length: number; key: number }>;
};

export function articleContentState(
    html: string,
    embeddedMediaIds: string[],
    inlineMediaIds: Record<string, string> = {}
): { blocks: DraftBlock[]; entities: DraftEntity[] } {
    const blocks: DraftBlock[] = [];
    const entities: DraftEntity[] = [];

    const walkInline = (
        node: Parse5Node,
        ctx: { text: string; styles: DraftBlock["inline_style_ranges"]; entityRanges: DraftBlock["entity_ranges"] }
    ) => {
        for (const child of node.childNodes ?? []) {
            if (child.nodeName === "#text") {
                ctx.text += child.value ?? "";
                continue;
            }

            const offset = ctx.text.length;
            walkInline(child, ctx);
            const length = ctx.text.length - offset;
            if (!length) continue;

            if (child.nodeName === "strong" || child.nodeName === "b") {
                (ctx.styles ??= []).push({ offset, length, style: "bold" });
            }

            if (child.nodeName === "u") {
                (ctx.styles ??= []).push({ offset, length, style: "underline" });
            }

            if (child.nodeName === "a") {
                const url = (child.attrs ?? []).find((attr) => attr.name === "href")?.value;
                if (url) {
                    const key = entities.length;
                    entities.push({
                        key: String(key),
                        value: {
                            type: "link",
                            mutability: "mutable",
                            data: { url },
                        },
                    });
                    (ctx.entityRanges ??= []).push({ offset, length, key });
                }
            }
        }
    };

    const makeBlock = (
        text: string,
        type: string,
        styles: DraftBlock["inline_style_ranges"] = [],
        entityRanges: DraftBlock["entity_ranges"] = []
    ): DraftBlock => ({
        key: `b${blocks.length}`,
        text,
        type,
        ...(styles?.length ? { inline_style_ranges: styles } : {}),
        ...(entityRanges?.length ? { entity_ranges: entityRanges } : {}),
    });

    const pushImage = (mediaId: string) => {
        const key = entities.length;
        entities.push({
            key: String(key),
            value: {
                type: "image",
                mutability: "immutable",
                data: {
                    media_items: [{ media_category: "tweet_image", media_id: mediaId }],
                },
            },
        });
        blocks.push(makeBlock(" ", "atomic", [], [{ offset: 0, length: 1, key }]));
    };

    const pushBlock = (node: Parse5Node, type: string) => {
        const ctx: {
            text: string;
            styles: DraftBlock["inline_style_ranges"];
            entityRanges: DraftBlock["entity_ranges"];
        } = { text: "", styles: [], entityRanges: [] };
        walkInline(node, ctx);
        if (ctx.text.trim()) {
            blocks.push(makeBlock(ctx.text, type, ctx.styles, ctx.entityRanges));
        }

        for (const src of collectArticleImageSrcs(node)) {
            const mediaId = inlineMediaIds[src];
            if (mediaId) pushImage(mediaId);
        }
    };

    const fragment = parseFragment(html ?? "") as Parse5Node;
    for (const node of fragment.childNodes ?? []) {
        switch (node.nodeName) {
            case "h1":
                pushBlock(node, "header-one");
                break;
            case "h2":
                pushBlock(node, "header-two");
                break;
            case "h3":
                pushBlock(node, "header-two");
                break;
            case "ul":
            case "ol":
                for (const li of (node.childNodes ?? []).filter((child) => child.nodeName === "li")) {
                    pushBlock(li, node.nodeName === "ol" ? "ordered-list-item" : "unordered-list-item");
                }
                break;
            case "#text":
                if ((node.value ?? "").trim()) {
                    blocks.push(makeBlock(node.value ?? "", "unstyled"));
                }
                break;
            default:
                pushBlock(node, "unstyled");
                break;
        }
    }

    if (!blocks.length) {
        blocks.push(makeBlock(stripComposerBodyForEditor("normal", html), "unstyled"));
    }

    for (const mediaId of embeddedMediaIds) {
        if (mediaId) pushImage(mediaId);
    }

    return { blocks, entities };
}