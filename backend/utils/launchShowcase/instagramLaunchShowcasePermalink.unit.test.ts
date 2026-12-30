import {
    instagramPermalinksReferToSamePost,
    instagramShortcodeFromPostUrl,
    isInstagramGraphMediaId,
} from "./instagramLaunchShowcasePermalink";

describe("instagramLaunchShowcasePermalink", () => {
    it("treats numeric strings as Graph media ids", () => {
        expect(isInstagramGraphMediaId("17841400009999999")).toBe(true);
        expect(isInstagramGraphMediaId("Ddk_-biGzR8")).toBe(false);
    });

    it("extracts shortcodes from p, reel, and tv URLs", () => {
        expect(instagramShortcodeFromPostUrl("https://www.instagram.com/p/Ddk_-biGzR8/")).toBe("Ddk_-biGzR8");
        expect(instagramShortcodeFromPostUrl("https://instagram.com/reel/ABC/")).toBe("ABC");
    });

    it("matches equivalent permalinks regardless of host or trailing slash", () => {
        expect(
            instagramPermalinksReferToSamePost(
                "https://www.instagram.com/p/Ddk_-biGzR8/",
                "https://instagram.com/p/Ddk_-biGzR8"
            )
        ).toBe(true);
        expect(
            instagramPermalinksReferToSamePost(
                "https://www.instagram.com/p/AAA/",
                "https://www.instagram.com/p/BBB/"
            )
        ).toBe(false);
    });
});