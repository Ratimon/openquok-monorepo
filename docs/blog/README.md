# Blog handoff packs (`docs/blog`)

Secret-admin **copy & paste** sources for [openquok.com/blog](https://www.openquok.com/blog). Each `*-blog-manager-copy-paste.md` file matches one CMS post: metadata, Audience card, FAQ / HowTo / Product fields, and `content` HTML.

**Rules:** [web-seo-blog.mdc](../.cursor/rules/web-seo-blog.mdc) — keep FAQ and HowTo in form fields; preserve inline `data-storage-path` images when refreshing body HTML.

## Pack index (git)

| Pack file | Live slug | Notes |
| --- | --- | --- |
| `pick-your-always-on-agent-…-copy-paste.md` | `pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse` | **2026-12:** `/agents/claude` desktop MCP (was `claude-cowork`) |
| `best-grok-bot-alternatives-2026-…-copy-paste.md` | `best-grok-bot-alternatives-in-2026-for-openquok-social-scheduling` | 4 inline images |
| `grok-bot-vs-grok-build-…-copy-paste.md` | `grok-bot-vs-grok-build-pick-your-openquok-xai-surface` | Grok Build 2.0 refresh; 3 inline images |
| `grokbot-second-brain-…-copy-paste.md` | `grokbot-second-brain-full-guide-openquok-full-prompts` | |
| `choose-model-agnostic-agent-…-copy-paste.md` | `how-to-choose-your-own-ai-agent-harness-for-social-media-management` | 5 inline images |
| `how-to-post-to-social-media-with-gemini-task-argon-openquok-…-copy-paste.md` | `how-to-post-to-social-media-with-gemini-task-argon-openquok` | 2 inline images |
| `browser-extension-social-scheduler-directory-launch-openquok-chrome-edge-firefox-…-copy-paste.md` | `browser-extension-social-scheduler-directory-launch-openquok-chrome-edge-firefox` | Feature walkthrough |
| `how-to-use-claude-for-an-automated-youtube-channel-…-copy-paste.md` | *(match slug in file header)* | |
| `how-to-make-motion-videos-with-claude-opus-55-…-copy-paste.md` | *(match slug in file header)* | Uses `/agents/claude` |
| `linkedin-b2b-strategy-…-copy-paste.md` | *(match slug in file header)* | |
| `how-to-build-free-backlinks-…-copy-paste.md` | *(match slug in file header)* | |
| `how-to-choose-self-host-social-scheduler-stack-…-copy-paste.md` | `how-to-choose-self-host-social-scheduler-stack-openquok-vs-postiz-architecture` | |
| `gsc-track-b-blog-backlog-…-copy-paste.md` | Internal backlog | Not a public post |

## Live posts without a pack yet (add when you refresh CMS)

Examples on [blog index](https://www.openquok.com/blog) with no `docs/blog/*` handoff file yet: Reddit SaaS playbook, OpenQuok vs Postiz (short compare), AI agents for Reddit, Claude faceless YouTube (may overlap `how-to-use-claude-…` pack — verify slug in admin).

## CMS refresh priority (2026-12)

1. **Pick Your Always-On Agent** — one `claude-cowork` link in Claude Duet section → `/agents/claude`.
2. **Grok Bot vs Grok Build** — paste from pack if not already on production (7 FAQs, 3 images).
3. Re-run inline-image checklist after every HTML paste.