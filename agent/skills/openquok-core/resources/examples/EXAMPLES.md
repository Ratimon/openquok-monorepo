# OpenQuok CLI — JSON post examples

Copy-paste payloads for `openquok posts:create --json ./examples/<file>.json`. Each file uses the **POST /public/posts** shape (`scheduledAt`, `status`, `body`, `integrationIds`, optional `media`, `providerSettingsByIntegrationId`, …).

## Before you post

1. Replace `<integration-id>` with a UUID from `openquok integrations:list`.
2. Replace `<media-id>`, `<reply-media-id>`, and `https://cdn.example.com/…` paths with `{id, path}` from `openquok upload` or `openquok upload-from-url` (Rule 2 in [SKILL.md](../../SKILL.md)). Follow-up reply images use the same `media` shape on `replies[]` rows — upload each file before `posts:create`.
3. Run `openquok integrations:settings <integration-id>` for `maxLength`, `rules`, and allow-listed `integrations:trigger` methods.

Global plugs (likes-threshold channel rules) are configured with `plugs:*` commands — see [plugs.md](../plugs.md).

```bash
openquok posts:create --json ./examples/threads-text-only.json
```

## Threads

| File | Scenario |
| --- | --- |
| [threads-text-only.json](./threads-text-only.json) | Text-only scheduled post |
| [threads-with-image.json](./threads-with-image.json) | Single image |
| [threads-media-carousel.json](./threads-media-carousel.json) | Multi-image carousel |
| [threads-follow-up-replies.json](./threads-follow-up-replies.json) | `threads.replies` chain (text only) |
| [threads-follow-up-reply-with-image.json](./threads-follow-up-reply-with-image.json) | `threads.replies` with image on a reply row |
| [threads-thread-finisher.json](./threads-thread-finisher.json) | Finisher + follow-ups |
| [threads-engagement-plug.json](./threads-engagement-plug.json) | Internal plug — `threads.internalEngagementPlug` (same-account delayed reply) |
| [threads-cross-account-plug.json](./threads-cross-account-plug.json) | Internal plug — `threads.crossAccountPlugs` (comment from other Threads channels) |

## Facebook Page

| File | Scenario |
| --- | --- |
| [facebook-text-only.json](./facebook-text-only.json) | Text feed post |
| [facebook-with-image.json](./facebook-with-image.json) | Single photo |
| [facebook-link-preview.json](./facebook-link-preview.json) | Link preview (`url`) |
| [facebook-reel.json](./facebook-reel.json) | Reel from MP4 |
| [facebook-story.json](./facebook-story.json) | Story (`post_type: story`) |
| [facebook-multi-photo.json](./facebook-multi-photo.json) | Multi-photo carousel |
| [facebook-follow-up-comment.json](./facebook-follow-up-comment.json) | Follow-up comments via `replies` (text only) |
| [facebook-follow-up-comment-with-image.json](./facebook-follow-up-comment-with-image.json) | Follow-up comment with one image on `facebook.replies[]` |

## Instagram

Shared recipes — use the same JSON with `instagram-standalone` or `instagram-business` integration UUIDs.

| File | Scenario |
| --- | --- |
| [instagram-feed-post.json](./instagram-feed-post.json) | Feed image |
| [instagram-carousel.json](./instagram-carousel.json) | Multi-image carousel |
| [instagram-reel.json](./instagram-reel.json) | Reel (MP4) |
| [instagram-reel-ai-disclosure.json](./instagram-reel-ai-disclosure.json) | Reel with `is_ai_generated` |
| [instagram-story.json](./instagram-story.json) | Story |
| [instagram-trial-reel.json](./instagram-trial-reel.json) | Trial Reel + collaborators |
| [instagram-follow-up-comments.json](./instagram-follow-up-comments.json) | Text follow-ups via `instagram.replies` |

## YouTube

| File | Scenario |
| --- | --- |
| [youtube-video-title-privacy.json](./youtube-video-title-privacy.json) | Video + title + privacy |
| [youtube-with-tags.json](./youtube-with-tags.json) | Nested `youtube.*` + tags |
| [youtube-with-thumbnail.json](./youtube-with-thumbnail.json) | Custom thumbnail |
| [youtube-flat-settings.json](./youtube-flat-settings.json) | Flat `--settings`-style keys |

## TikTok

| File | Scenario |
| --- | --- |
| [tiktok-video-direct-post.json](./tiktok-video-direct-post.json) | Direct publish + privacy |
| [tiktok-photo-carousel.json](./tiktok-photo-carousel.json) | Photo carousel + title |
| [tiktok-upload-inbox.json](./tiktok-upload-inbox.json) | Creator inbox (`UPLOAD`) |
| [tiktok-private-draft.json](./tiktok-private-draft.json) | Private draft (`SELF_ONLY`) |

## LinkedIn

| File | Scenario |
| --- | --- |
| [linkedin-text-post.json](./linkedin-text-post.json) | Personal profile text |
| [linkedin-document-carousel.json](./linkedin-document-carousel.json) | Image → PDF document carousel (`post_as_images_carousel`, `carousel_name`) |
| [linkedin-with-video.json](./linkedin-with-video.json) | Single MP4 video |
| [linkedin-follow-up-comment.json](./linkedin-follow-up-comment.json) | Text follow-up comments |
| [linkedin-page-document-carousel.json](./linkedin-page-document-carousel.json) | Page document carousel (`linkedin.postAsImagesCarousel`) |

## X

| File | Scenario |
| --- | --- |
| [x-article.json](./x-article.json) | X Premium article — publish on X at schedule time (`article_status: published`) |
| [x-article-draft.json](./x-article-draft.json) | Scheduled article → **draft on X** at due time (`article_status: draft`) |
| [x-follow-up-replies.json](./x-follow-up-replies.json) | Quote-less reply chain via `x.replies` (text only) |
| [x-follow-up-reply-with-image.json](./x-follow-up-reply-with-image.json) | Follow-up reply with image on `x.replies[]` |
| [x-cross-account-repost.json](./x-cross-account-repost.json) | Internal plug — `x.crossAccountPlugs` (repost from other X channels) |

## Dev.to

| File | Scenario |
| --- | --- |
| [devto-article-title-tags.json](./devto-article-title-tags.json) | Markdown article + title + tags |
| [devto-article-draft.json](./devto-article-draft.json) | Scheduled run → Dev.to draft (`article_status: draft`) |
| [devto-series.json](./devto-series.json) | Free-text series name |
| [devto-canonical.json](./devto-canonical.json) | Canonical URL syndication |
| [devto-organization.json](./devto-organization.json) | Organization id + cover `mainImage.path` |

## Bluesky

| File | Scenario |
| --- | --- |
| [bluesky-text-only.json](./bluesky-text-only.json) | Text-only scheduled post |
| [bluesky-images.json](./bluesky-images.json) | Multi-image post |
| [bluesky-follow-up.json](./bluesky-follow-up.json) | `bluesky.replies` follow-up |

## Skool

| File | Scenario |
| --- | --- |
| [skool-text-title-group.json](./skool-text-title-group.json) | Text post + required title and group |
| [skool-with-label.json](./skool-with-label.json) | Optional label id (flat keys) |
| [skool-with-image.json](./skool-with-image.json) | Main post with uploaded image |
| [skool-follow-up.json](./skool-follow-up.json) | `skool.replies` follow-up comments |

## Reddit

| File | Scenario |
| --- | --- |
| [reddit-global-caption.json](./reddit-global-caption.json) | Shared markdown caption only — no subreddit/title |
| [reddit-subreddit-title.json](./reddit-subreddit-title.json) | Nested `reddit.subreddit` + `reddit.title` |
| [reddit-with-image.json](./reddit-with-image.json) | Flat `subreddit` / `title` + uploaded image for handoff |

## Multi-channel

| File | Scenario |
| --- | --- |
| [multi-platform-campaign.json](./multi-platform-campaign.json) | Per-channel bodies + settings |

Per-channel feature matrices and CLI flags: `../{identifier}-examples.md`, [provider-settings.md](../provider-settings.md), and [plugs.md](../plugs.md).
