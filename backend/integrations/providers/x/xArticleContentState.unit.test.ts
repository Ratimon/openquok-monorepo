jest.mock("./xInlineImageUrl.js", () => ({
    isAllowedXInlineImageSrc: (src: string) => /^https?:\/\//i.test(src),
}));

import { articleContentState, listUniqueArticleImageSrcs } from "./xArticleContentState.js";

describe("listUniqueArticleImageSrcs", () => {
    it("collects allowed https image sources", () => {
        const html =
            '<p>Hi</p><img src="https://cdn.example.com/a.jpg" /><ul><li><img src="https://cdn.example.com/b.png" /></li></ul>';
        expect(listUniqueArticleImageSrcs(html)).toEqual([
            "https://cdn.example.com/a.jpg",
            "https://cdn.example.com/b.png",
        ]);
    });

    it("ignores non-http sources", () => {
        expect(listUniqueArticleImageSrcs('<img src="file:///tmp/x.jpg" />')).toEqual([]);
    });
});

describe("articleContentState", () => {
    it("maps headings, lists, links, and inline images", () => {
        const html = [
            "<h1>Title</h1>",
            '<p>Hello <strong>world</strong> and <a href="https://openquok.com">link</a></p>',
            "<h3>Sub</h3>",
            "<ul><li>One</li></ul>",
            '<img src="https://cdn.example.com/inline.jpg" />',
        ].join("");

        const state = articleContentState(
            html,
            ["attached-1"],
            { "https://cdn.example.com/inline.jpg": "inline-1" }
        );

        expect(state.blocks.some((block) => block.type === "header-one")).toBe(true);
        expect(state.blocks.some((block) => block.type === "header-two")).toBe(true);
        expect(state.blocks.some((block) => block.type === "unordered-list-item")).toBe(true);
        expect(state.blocks.filter((block) => block.type === "atomic")).toHaveLength(2);
        expect(state.entities.some((entity) => entity.value.type === "link")).toBe(true);
        expect(state.entities.some((entity) => entity.value.type === "image")).toBe(true);
    });
});