# Live blog audit — Claude agent URL (`/agents/claude`)

**Checked:** 2026-12-02 (HTML crawl of [sitemap](https://www.openquok.com/sitemap.xml) blog URLs).

**Redirects (not broken for visitors):** `GET /agents/claude-cowork` and `GET /docs/mcp-setup-guides/claude-cowork` return **308** → `/agents/claude` and `/docs/mcp-setup-guides/claude`. CMS should still use canonical targets in new edits.

---

## Your two posts (requested)

| Post | Slug | Links | Copy / SEO |
| --- | --- | --- | --- |
| Pick Your Always-On Agent | `pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse` | **OK** — `href="/agents/claude"`, no `claude-cowork` in HTML | OK (Duet section) |
| Motion videos + Opus 5.5 | `how-to-make-motion-videos-with-claude-opus-55-and-schedule-social-posts-with-openquok` | **OK** — body uses `/agents/claude` | **Needs CMS** — “Cowork” in Path B + Takeaway; image alt `Connect OpenQuok with Claude Cowork` |

**Pack:** `how-to-make-motion-videos-with-claude-opus-55-blog-manager-copy-paste.md` — re-paste `content`; keep 3 inline images.

---

## All blog posts — legacy `claude-cowork` in HTML

| Status | Count | Slugs |
| --- | ---: | --- |
| `href="/agents/claude-cowork"` and/or `…/mcp-setup-guides/claude-cowork` | **3** | See below |
| “Cowork” / “Claude Cowork” only (no legacy agent href) | **3** | Motion videos, Grok 4.7, ChatGPT Astra (heading anchors) |
| Clean | **~36** other indexed posts | — |

### Tier A — still emit legacy hrefs (paste in blog-manager)

| Post | Slug | Find (live HTML) | Replace with |
| --- | --- | --- | --- |
| Pick Your OpenQuok Harness | `pick-your-openquok-harness-openai-claude-microsoft-or-google` | `href="/agents/claude-cowork"`; TOC `#anthropic-claude-claude-duet-claude-code-and-claude-cowork` | `/agents/claude`; rename heading slug to `…-and-claude-desktop` (or match new H2 text) |
| Claude vs OpenAI | `claude-vs-openai-choose-openquok-and-the-right-agent-harness` | `href="/agents/claude-cowork"` | `href="/agents/claude"`; anchor text **Claude** or **Claude desktop MCP** |
| How to Post with Claude Fable | `how-to-post-to-social-media-with-claude-fable-51` | `href="/agents/claude-cowork"`, `href="/docs/mcp-setup-guides/claude-cowork"`, heading `Path B — Claude Cowork…` | `/agents/claude`, `/docs/mcp-setup-guides/claude`, **Path B — Claude desktop MCP** |

*No git handoff pack yet — edit in secret-admin or add a `*-copy-paste.md` when you refresh.*

### Tier B — wording only (links already canonical or N/A)

| Post | Slug | Note |
| --- | --- | --- |
| Motion videos | `how-to-make-motion-videos-with-claude-opus-55-and-schedule-social-posts-with-openquok` | Use pack in Tier A table |
| How to Post with Grok 4.7 | `how-to-post-to-social-media-with-grok-47` | TOC anchor `#if-you-also-use-claude-code-or-cowork` — optional rename to `…-or-claude-desktop` |
| How to Post with ChatGPT Astra | `how-to-post-to-social-media-with-chatgpt-gpt-6-astra` | “Cowork” in prose/FAQ only — search post and align to **Claude desktop MCP** |

### Verified clean (sample)

- `how-to-post-to-social-media-with-gemini-task-argon-openquok` — no `claude-cowork` href
- `grok-bot-vs-grok-build-pick-your-openquok-xai-surface` — no Cowork string in HTML (FAQ refresh still optional per pack)

---

## Suggested blog-manager order

1. **Motion videos** — full `content` from pack (quick win; pack ready).
2. **Claude Fable** — agent + MCP links + Path B heading.
3. **Pick Your Harness** + **Claude vs OpenAI** — single-link fixes each.
4. Grok 4.7 / ChatGPT Astra — optional anchor and prose pass.
5. Re-run: `curl -sL 'https://www.openquok.com/blog/<slug>' | rg 'claude-cowork|Claude Cowork'`

---

## Pack index pointer

Full handoff list: [README.md](./README.md).