import { metaGraphPublicUrlLookupCandidates } from "./metaGraphPublicUrlLookup";

describe("metaGraphPublicUrlLookupCandidates", () => {
    it("includes canonical Instagram permalink candidates", () => {
        const input = "https://www.instagram.com/p/Ddk_-biGzR8/?utm_source=ig";
        const candidates = metaGraphPublicUrlLookupCandidates(input);
        expect(candidates[0]).toBe(input);
        expect(candidates).toContain("https://www.instagram.com/p/Ddk_-biGzR8/");
        expect(candidates).toContain("https://www.instagram.com/p/Ddk_-biGzR8");
    });

    it("includes minimal permalink.php candidates for pfbid URLs", () => {
        const input =
            "https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&id=61591368794883&hoisted_section_header_type=recently_published";
        const candidates = metaGraphPublicUrlLookupCandidates(input);
        expect(candidates[0]).toBe(input);
        expect(candidates).toContain(
            "https://www.facebook.com/permalink.php?story_fbid=pfbid0kfVbUGrJDFJ&id=61591368794883"
        );
    });
});