/**
 * Social provider contracts for OAuth, tokens, and posting.
 * Shaped like the upstream social integration library; `IntegrationRecord` replaces ORM rows.
 */

import type { ExtensionPublishMode } from "openquok-common";
import type { GlobalPlugCatalogEntryDto, InternalPlugCatalogEntryDto } from "../utils/dtos/PlugDTO";

/** DB row shape used where the upstream library. */
export type IntegrationRecord = {
    id: string;
    organization_id: string;
    internal_id: string;
    name: string;
    picture: string | null;
    provider_identifier: string;
    type: string;
    token: string;
    refresh_token: string | null;
    token_expiration: string | null;
    root_internal_id: string | null;
    in_between_steps: boolean;
    refresh_needed: boolean;
    deleted_at: string | null;
    /** JSON-encoded array of titled fields (e.g. X Verified flag). */
    additional_settings: string;
};

export type ClientInformation = {
    client_id: string;
    client_secret: string;
    instanceUrl: string;
};

export type GenerateAuthUrlResponse = {
    url: string;
    codeVerifier: string;
    state: string;
};

export type AuthTokenDetails = {
    id: string;
    name: string;
    error?: string;
    accessToken: string;
    refreshToken?: string;
    expiresIn?: number;
    picture?: string;
    username: string;
    additionalSettings?: {
        title: string;
        description: string;
        type: "checkbox" | "text" | "textarea";
        value: unknown;
        regex?: string;
    }[];
};

export type PostResponse = {
    id: string;
    postId: string;
    releaseURL: string;
    /** Provider publish phase; `'pending'` means the workflow must poll via {@link SocialProvider.checkPostStatus}. */
    status: string;
    /** Opaque provider state for pending publish; not interpreted by generic code. */
    pendingData?: unknown;
};

/**
 * Returned by {@link SocialProvider.checkPostStatus} and {@link SocialProvider.finalizePost}.
 *
 * - `pending` — platform still processing; poll again later.
 * - `ready` — processing finished; call `finalizePost` for remaining mutations.
 * - `completed` — post fully published (`postId` / `releaseURL` set).
 *
 * After `finalizePost` mutations succeed on the platform, `checkPostStatus` must return
 * `completed` (not `ready`) so retries do not duplicate publishes, unless the finalize step
 * is idempotent.
 */
export type PendingCheckResponse =
    | { status: "pending"; pendingData: unknown }
    | { status: "ready"; pendingData: unknown }
    | { status: "completed"; postId: string; releaseURL: string };

export type PostDetails<T = unknown> = {
    id: string;
    message: string;
    settings: T;
};

export type ValidateCreatePostInput = {
    status: "draft" | "scheduled";
    mediaCount: number;
    /** Caption after `stripComposerBodyForEditor` for this provider's editor mode. */
    message?: string;
    /** Raw composer storage (HTML or plain text) before editor transform. */
    rawMessage?: string;
    /** Per-integration provider settings from the composer or API (`providerSettingsByIntegrationId`). */
    providerSettings?: unknown;
    /** `integrations.additional_settings` JSON — used by X for Verified / Premium checks. */
    additionalSettings?: string | null;
};

export type AnalyticsData = {
    label: string;
    data: Array<{ total: string; date: string }>;
    percentageChange: number;
    /** When true, totals are averaged over `data` (e.g. rate-style metrics). */
    average?: boolean;
};

export interface IAuthenticator {
    authenticate(
        params: { code: string; codeVerifier: string; refresh?: string },
        clientInformation?: ClientInformation
    ): Promise<AuthTokenDetails | string>;
    refreshToken(refreshToken: string): Promise<AuthTokenDetails>;
    reConnect?(
        id: string,
        requiredId: string,
        accessToken: string
    ): Promise<Omit<AuthTokenDetails, "refreshToken" | "expiresIn">>;
    generateAuthUrl(clientInformation?: ClientInformation): Promise<GenerateAuthUrlResponse>;
    analytics?(id: string, accessToken: string, date: number): Promise<AnalyticsData[]>;
    /**
     * Per-post (published media / thread) insights. `postId` here is the provider’s public object id
     * stored in `posts.release_id` after publish, not the app’s `posts.id`.
     */
    postAnalytics?(
        integrationId: string,
        accessToken: string,
        releaseId: string,
        fromDateDays: number
    ): Promise<AnalyticsData[]>;
    changeNickname?(id: string, accessToken: string, name: string): Promise<{ name: string }>;
    changeProfilePicture?(id: string, accessToken: string, url: string): Promise<{ url: string }>;
    missing?(id: string, accessToken: string): Promise<{ id: string; url: string }[]>;
}

export interface ISocialMediaIntegration {
    post(
        id: string,
        accessToken: string,
        postDetails: PostDetails[],
        integration: IntegrationRecord
    ): Promise<PostResponse[]>;

    /**
     * Like `post`, but may return `status: 'pending'` with `pendingData` for providers that
     * upload or transcode asynchronously before the final publish step.
     */
    postPending?(
        id: string,
        accessToken: string,
        postDetails: PostDetails[],
        integration: IntegrationRecord
    ): Promise<PostResponse[]>;

    comment?(
        id: string,
        postId: string,
        lastCommentId: string | undefined,
        accessToken: string,
        postDetails: PostDetails[],
        integration: IntegrationRecord
    ): Promise<PostResponse[]>;
}

export type FetchPageInformationResult = {
    id: string;
    name: string;
    access_token: string;
    picture: string;
    username: string;
};

export type ConnectPrefillInput = { field: string; value: string };

export type ConnectPrefillResult =
    | { skipped: true }
    | { updates: Record<string, string>; did?: string };

export interface SocialProvider extends IAuthenticator, ISocialMediaIntegration {
    identifier: string;
    name: string;
    refreshWait?: boolean;
    convertToJPEG?: boolean;
    refreshCron?: boolean;
    dto?: unknown;
    maxLength: (additionalSettings?: unknown) => number;
    isWeb3?: boolean;
    isChromeExtension?: boolean;
    /** When set with `isChromeExtension`, overrides default `server_api` publish (e.g. Reddit handoff). */
    extensionPublishMode?: ExtensionPublishMode;
    extensionCookies?: { name: string; domain: string }[];
    editor: "none" | "normal" | "markdown" | "html";
    customFields?: () => Promise<
        {
            key: string;
            label: string;
            defaultValue?: string;
            validation: string;
            type: "text" | "password";
        }[]
    >;
    toolTip?: string;
    oneTimeToken?: boolean;
    isBetweenSteps: boolean;
    /**
     * Optional account list after OAuth when {@link isBetweenSteps} is true (e.g. Instagram Business).
     * Returned in the same HTTP response as connect, matching common “social-connect + pages” flows.
     */
    pages?(accessToken: string): Promise<unknown[]>;
    scopes: string[];
    externalUrl?: (url: string) => Promise<{ client_id: string; client_secret: string }>;
    mention?: (
        token: string,
        data: { query: string },
        id: string,
        integration: IntegrationRecord
    ) => Promise<{ id: string; label: string; image: string; doNotCache?: boolean }[] | { none: true }>;
    mentionFormat?(idOrHandle: string, name: string): string;
    fetchPageInformation?(accessToken: string, data: unknown): Promise<FetchPageInformationResult>;

    /**
     * Optional connect-form prefill (e.g. resolve PDS URL from handle). Invoked by
     * `GET /integrations/connect-prefill/:providerIdentifier`.
     */
    connectPrefill?(input: ConnectPrefillInput): Promise<ConnectPrefillResult>;

    /**
     * Optional provider-owned validation for creating/scheduling posts in our app.
     * Return a human-friendly message when invalid; return null/undefined when valid.
     */
    validateCreatePost?(input: ValidateCreatePostInput): string | null | undefined;

    /** Channel-level plug definitions (likes threshold, etc.); omit when unsupported. */
    globalPlugCatalog?: () => GlobalPlugCatalogEntryDto[];

    /** Post-compose plugs (delayed reply on same channel); omit when unsupported. */
    internalPlugCatalog?: () => InternalPlugCatalogEntryDto[];

    /**
     * Natural-language description of provider-specific rules, surfaced by
     * `GET /public/integration-settings/:id`. Free-form text intended for
     * downstream agents/LLMs that need to know constraints (e.g. character
     * limits, allowed media types, posting cadence).
     */
    rules?: string;

    /**
     * Allow-listed methods on the provider that can be invoked via
     * `POST /public/integration-trigger/:id`. The `methodName` must match a
     * public method on the provider class with the signature
     * `(accessToken, data, internalId, integration) => Promise<unknown>`.
     * Omit (or return `[]`) to forbid all trigger invocations.
     */
    tools?: () => Array<{ methodName: string; description: string; dataSchema?: unknown }>;

    /**
     * Optional per-provider settings schema returned by
     * `GET /public/integration-settings/:id`. Shape is provider-defined (e.g.
     * a JSON-schema object); when omitted the endpoint returns the literal
     * `"No additional settings required"`.
     */
    settingsSchema?: () => unknown;

    /**
     * Poll async publish progress after `postPending`. Omit when the provider does not use pending publish.
     */
    checkPostStatus?(
        accessToken: string,
        pendingData: unknown,
        integration: IntegrationRecord
    ): Promise<PendingCheckResponse>;

    /**
     * Run remaining publish mutations after `checkPostStatus` returns `ready`.
     * Pair with `postPending` / `checkPostStatus` on the same provider.
     */
    finalizePost?(
        accessToken: string,
        pendingData: unknown,
        integration: IntegrationRecord
    ): Promise<PendingCheckResponse>;
}
