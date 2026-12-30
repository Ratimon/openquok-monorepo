export type LaunchShowcasePlatform = "x" | "facebook" | "instagram" | "threads" | "tiktok" | "youtube";

export type LaunchShowcaseEntryStatus = "draft" | "queued" | "approved" | "rejected" | "unpublished";

export type LaunchShowcaseSku = "free" | "standard" | "premium";

export type LaunchShowcaseBundledSku = "standard" | "premium";

export type LaunchShowcaseOrganizationEntitlementsRow = {
    organization_id: string;
    bundled_launch_sku: LaunchShowcaseBundledSku | null;
    bundled_launch_grant_consumed: boolean;
    credit_balance: number;
    extra_slot_expires_at: string | null;
    default_import_product_profile_id: string | null;
};

export type LaunchShowcasePostSource = "openquok" | "native";

export type LaunchShowcaseMediaKind = "video" | "text" | "image";

export type LaunchShowcaseEntryPreviewShareSettings = {
    preview_share_enabled: boolean;
    preview_share_token_hash: string | null;
    preview_share_rotated_at: string | null;
};

export type LaunchShowcaseEntryRow = {
    id: string;
    organization_id: string;
    product_profile_id: string;
    slug: string;
    status: LaunchShowcaseEntryStatus;
    launch_sku: LaunchShowcaseSku;
    target_launch_sku: LaunchShowcaseSku;
    approved_at: string | null;
    review_queued_at: string | null;
    dofollow_override: "follow" | "nofollow" | null;
    submit_gate_waived: boolean;
    top3_dofollow_grace_until?: string | null;
    created_by_user_id: string | null;
    preview_share_enabled?: boolean;
    preview_share_token_hash?: string | null;
    preview_share_rotated_at?: string | null;
    draft_lead_post_url?: string | null;
    draft_integration_id?: string | null;
    draft_updated_at?: string | null;
    last_rejection_reason?: string | null;
    last_rejected_at?: string | null;
    last_rejected_by_user_id?: string | null;
};

export type LaunchShowcaseNoteRating = "not_helpful" | "somewhat_helpful" | "helpful";

export type LaunchShowcaseAdminSubmissionKind =
    | "first_listing"
    | "additional_listing"
    | "resubmit_after_reject";

export type LaunchShowcaseQualifyingNoteEvidence = {
    noteId: string;
    postGroupId: string;
    bodySnippet: string;
    createdAt: string;
    chartEntrySlug: string;
    chartProductName: string | null;
    /** True when the note is on the listing entry under review (submit gate leg A on own showcased post). */
    onOwnListing?: boolean;
};

export type LaunchShowcaseQualifyingRatingEvidence = {
    noteId: string;
    rating: LaunchShowcaseNoteRating;
    createdAt: string;
    chartEntrySlug: string;
    chartProductName: string | null;
};

export type LaunchShowcaseNoteDetailRow = {
    id: string;
    post_group_id: string;
    body: string;
    prompt_key: string;
    question_text: string;
    author_user_id: string;
    author_product_profile_id: string | null;
    created_at: string;
};

export type LaunchShowcaseProductProfileJoin = {
    id: string;
    name: string;
    tagline: string | null;
    description: string | null;
    website_url: string | null;
    logo_url: string | null;
    profile_data: Record<string, unknown> | null;
};

export type LaunchShowcasePostGroupRow = {
    id: string;
    entry_id: string;
    scheduler_post_group: string | null;
    on_chart: boolean;
    published_at: string;
};

export type LaunchShowcasePostRow = {
    id: string;
    post_group_id: string;
    integration_id: string;
    external_id: string;
    post_id: string | null;
    source: LaunchShowcasePostSource;
    media_kind: LaunchShowcaseMediaKind;
    platform: LaunchShowcasePlatform;
    title: string | null;
    caption: string | null;
    post_url: string;
    published_at: string;
    preview_storage_key: string | null;
};

export type LaunchShowcaseClaimPrefill = {
    recipientEmail: string;
    businessName: string;
    tagline?: string | null;
    logoUrl?: string | null;
    sourceUrl?: string | null;
    outreachSentAt?: string | null;
};

export type LaunchShowcaseClaimRow = {
    id: string;
    token_hash: string;
    product_profile_id: string | null;
    prefill: LaunchShowcaseClaimPrefill;
    claimed_by_user_id: string | null;
    claimed_at: string | null;
    expires_at: string | null;
    created_at: string;
};

export type ShowcasePostMetrics = {
    viewCount: number | null;
    likeCount: number | null;
    commentCount: number | null;
    shareCount: number | null;
};

export type ShowcaseOwnedPost = {
    externalId: string;
    postUrl: string;
    title: string | null;
    caption: string;
    publishedAt: string;
    mediaKind: LaunchShowcaseMediaKind;
    metrics: ShowcasePostMetrics;
    /** Ephemeral platform URL for ingest-time preview copy; not for hotlinking on public pages. */
    previewSourceUrl?: string | null;
};

export type ShowcasePostSnapshotTarget = LaunchShowcasePostRow & {
    organization_id: string;
    entry_id: string;
    provider_identifier: string;
};

export type LaunchShowcaseChartTab =
    | "top"
    | "rising"
    | "new"
    | "video"
    | "text"
    | "images"
    | "useful_insights";

export type LaunchShowcaseChartRowRpc = {
    post_group_id: string;
    entry_id: string;
    listing_slug: string;
    business_name: string;
    business_logo_url: string | null;
    rank: number;
    rank_delta: number | null;
    view_gain: number;
    comment_gain: number;
    share_gain: number;
    like_gain: number;
    gain_is_lifetime: boolean;
    group_published_at: string;
    has_video: boolean;
    has_text: boolean;
    has_image: boolean;
    top_note_id: string | null;
    top_note_score: number | null;
    top_note_rating_count: number | null;
    rising_view_gain_delta: number | null;
    week_community_note_count: number;
    total_count: number;
};

export type LaunchShowcaseNoteRow = {
    id: string;
    post_group_id: string;
    body: string;
    prompt_key: string;
    question_text: string;
    author_user_id: string;
};

export type LaunchShowcasePublicProductCatalogSort = "newest" | "name";

export type LaunchShowcasePublicProductCatalogRowRpc = {
    slug: string;
    launch_sku: LaunchShowcaseSku;
    approved_at: string;
    name: string;
    tagline: string | null;
    logo_url: string | null;
    website_url: string | null;
    profile_data: Record<string, unknown>;
    total_count: number;
};

export type LaunchShowcasePublicProductTagRowRpc = {
    tag_label: string;
    tag_slug: string;
    product_count: number;
};

export type LaunchShowcaseProductReviewRow = {
    id: string;
    entry_id: string;
    author_user_id: string;
    rating: number;
    body: string | null;
    is_hidden: boolean;
    report_count: number;
    created_at: string;
    updated_at: string;
};

export type LaunchShowcaseProductReviewReplyRow = {
    id: string;
    review_id: string;
    author_user_id: string;
    body: string;
    created_at: string;
    updated_at: string;
};

export type LaunchShowcasePublicUserBriefRow = {
    id: string;
    username: string | null;
    full_name: string | null;
    avatar_url: string | null;
};

export type LaunchShowcaseProductUpdateMetricsSnapshot = {
    followerCount?: number;
    reviewCount?: number;
    averageRating?: number | null;
};

export type LaunchShowcaseProductUpdateRow = {
    id: string;
    entry_id: string;
    author_user_id: string;
    title: string | null;
    body: string;
    metrics_snapshot: LaunchShowcaseProductUpdateMetricsSnapshot | null;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
};

export type LaunchShowcaseProductUpdateCommentRow = {
    id: string;
    update_id: string;
    author_user_id: string;
    parent_comment_id: string | null;
    body: string;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
};