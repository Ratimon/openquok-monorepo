import { createHmac, randomBytes } from "crypto";

import { TwitterApi } from "twitter-api-v2";

import { config } from "../../../config/GlobalConfig";
import { ProviderAccessTokenExpiredError } from "../../../errors/ProviderIntegrationErrors";
import { oauthFrontendOrigin } from "../../utils/oauthFrontendOrigin";
import { oauthFrontendSocialCallbackPath } from "../../utils/oauthFrontendCallbackPath";

export type XReplySettings = "following" | "mentionedUsers" | "subscribers" | "verified";

export function xRedirectUri(): string {
    return `${oauthFrontendOrigin()}${oauthFrontendSocialCallbackPath("x")}`;
}

export function xOAuth(): { apiKey: string; apiSecret: string } {
    return (config.integrations as { x: { apiKey: string; apiSecret: string } }).x;
}

export function parseXAccessToken(stored: string): { accessToken: string; accessSecret: string } {
    const idx = stored.indexOf(":");
    if (idx <= 0) {
        throw new ProviderAccessTokenExpiredError("X access token is malformed; reconnect the channel");
    }
    const accessToken = stored.slice(0, idx);
    const accessSecret = stored.slice(idx + 1);
    if (!accessToken || !accessSecret) {
        throw new ProviderAccessTokenExpiredError("X access token is malformed; reconnect the channel");
    }
    return { accessToken, accessSecret };
}

export function formatXAccessToken(accessToken: string, accessSecret: string): string {
    return `${accessToken}:${accessSecret}`;
}

export function createXAppClient(): TwitterApi {
    const { apiKey, apiSecret } = xOAuth();
    if (!apiKey || !apiSecret) {
        throw new Error("X OAuth is not configured");
    }
    return new TwitterApi({ appKey: apiKey, appSecret: apiSecret });
}

export function createXUserClient(storedToken: string): TwitterApi {
    const { apiKey, apiSecret } = xOAuth();
    const { accessToken, accessSecret } = parseXAccessToken(storedToken);
    return new TwitterApi({
        appKey: apiKey,
        appSecret: apiSecret,
        accessToken,
        accessSecret,
    });
}

export function xReleaseUrl(_username: string, tweetId: string): string {
    return `https://x.com/i/status/${tweetId}`;
}

/** Opens the in-app X article editor for a draft created via the Articles API. */
export function xArticleDraftEditUrl(draftId: string): string {
    const id = String(draftId ?? "").trim();
    if (!id) {
        return "https://x.com/compose/articles";
    }
    return `https://x.com/compose/articles/edit/${id}`;
}

function oauthPercentEncode(value: string): string {
    return encodeURIComponent(value)
        .replace(/!/g, "%21")
        .replace(/\*/g, "%2A")
        .replace(/'/g, "%27")
        .replace(/\(/g, "%28")
        .replace(/\)/g, "%29");
}

/** OAuth 1.0a Authorization header for unsigned JSON POST bodies (X Articles API). */
export function signXOAuth1(
    method: string,
    url: string,
    accessToken: string,
    accessSecret: string
): string {
    const { apiKey, apiSecret } = xOAuth();
    const params: Record<string, string> = {
        oauth_consumer_key: apiKey,
        oauth_nonce: randomBytes(16).toString("hex"),
        oauth_signature_method: "HMAC-SHA1",
        oauth_timestamp: String(Math.floor(Date.now() / 1000)),
        oauth_token: accessToken,
        oauth_version: "1.0",
    };

    const paramString = Object.keys(params)
        .sort()
        .map((key) => `${oauthPercentEncode(key)}=${oauthPercentEncode(params[key]!)}`)
        .join("&");

    const baseString = [
        method.toUpperCase(),
        oauthPercentEncode(url.split("?")[0] ?? url),
        oauthPercentEncode(paramString),
    ].join("&");

    const signingKey = `${oauthPercentEncode(apiSecret)}&${oauthPercentEncode(accessSecret)}`;
    params.oauth_signature = createHmac("sha1", signingKey).update(baseString).digest("base64");

    return (
        "OAuth " +
        Object.keys(params)
            .sort()
            .map((key) => `${oauthPercentEncode(key)}="${oauthPercentEncode(params[key]!)}"`)
            .join(", ")
    );
}
