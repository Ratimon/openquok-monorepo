# Schedule Dev.to posts, tags, and series with OpenQuok — secret-admin copy & paste

**Workflow:** secret-admin → **blog-manager** → edit existing post. Paste each fenced block into the matching field. Paste **content** into **Content → HTML source**.  
**Published (synced):** [Schedule Dev.to posts, tags, and series with OpenQuok](https://www.openquok.com/blog/schedule-devto-posts-tags-and-series-with-openquok) (pack adds per-channel settings, Dev.to draft examples, recipe table—re-paste HTML + FAQ #11 to CMS).  
**Topic:** [Product Updates](https://www.openquok.com/blog/topic/productupdates) (`productupdates`).  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only**. Do not paste them again into `content` HTML ([web-seo-blog](../../.cursor/rules/web-seo-blog.mdc)).  
**Related:** [Viral X Articles repurpose](/blog/how-to-write-viral-x-articles-repurpose-automation-with-grok-bot) · [Build Backlinks for Dev.to](/build-backlinks/dev-to) · [Dev.to channel](/channels/devto) · [Grok Bot guide](/blog/grokbot-second-brain-full-guide-openquok-ai-social-media-manager-full-prompts).  
**Cover (live):** `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.4495060222445507.png`  
**Inline images (1 — do not drop):** Technical Article Editor `…018620511544648277.png`.

---

## title

```
Schedule Dev.to posts, tags, and series with OpenQuok
```

## slug

```
schedule-devto-posts-tags-and-series-with-openquok
```

## description

```
Schedule Dev.to markdown with per-channel title, tags, series, canonical, cover, and draft-or-live article status. Connect with a DEV API key, approve on kanban, then publish from the dashboard, public API, CLI, or agents.
```

## topic

```
Product Updates (slug: productupdates)
```

## reading_time_minutes

```
5
```

---

## Audience card — preset

```
developers
```

## Audience card — title

```
Developers
```

## Audience card — description

```
You publish dev content to Dev.to with tags and series from OpenQuok.
```

## Audience card — audience_type (optional)

```
Developers scheduling technical articles
```

---

## product.name

```
OpenQuok for Dev.to
```

## product.description

```
Schedule Dev.to posts with tags, series, and Save as draft on Dev.to when you need a native edit pass—then review analytics in the workspace.
```

## product.brand

```
OpenQuok
```

## product.url

```
https://www.openquok.com/channels/devto
```

---

*(Live post has no HowTo accordion — do not set `howto_name` in CMS.)*

---

## FAQ

### FAQ 1 question

```
How do I connect Dev.to to OpenQuok?
```

### FAQ 1 answer

```html
<p>Sign up for free, open a workspace, and choose Add channel → Dev.to. Paste an API key from DEV Settings → Extensions. There is no operator OAuth app for Dev.to.</p><p>OpenQuok stores the key on the server so it can publish for you. List and connect APIs never return the secret. If a key leaks, rotate it in DEV Settings and reconnect. See <a href="/docs/channels/connect">connect channels</a>, <a href="/docs/social-integration/devto">Dev.to social integration</a>, and <a href="/docs/social-integration/devto">how OpenQuok stores the API key</a>. Self-host operators follow the <a href="/docs/social-integration/devto">self-host Dev.to setup guide</a>.</p>
```

### FAQ 2 question

```
Do I write the article body as markdown?
```

### FAQ 2 answer

```html
<p>Yes. Write the body as markdown in the main post editor. OpenQuok sends that body to DEV Community when the scheduled run fires and you have approved the row.</p><p>Unlock <strong>Edit content</strong> for Dev.to—or open <strong>Dev.to settings</strong> in the composer—and set title, tags (max four), series, cover, organization, canonical URL, AI disclosure, and <strong>Article status</strong> (<strong>Save as draft on Dev.to</strong> vs publish live). Those fields are per channel, not a second markdown file. Shapes match <a href="/docs/public-api-providers/devto">Dev.to API settings</a> and <a href="/docs/platforms/per-channel-settings">per-channel settings</a>.</p>
```

### FAQ 3 question

```
How many tags can I set on a scheduled article?
```

### FAQ 3 answer

```html
<p>Dev.to allows at most four tags. OpenQuok can suggest tags from the connected account when DEV returns them; you can also type tag names freely. The title must be at least two characters before you schedule.</p><p>See <a href="/docs/public-api-providers/devto">Dev.to API settings</a> and <a href="/docs/cli-examples/devto">Dev.to CLI examples</a>. For a shipped walkthrough, read <a href="/blog/schedule-devto-posts-tags-and-series-with-openquok">Schedule Dev.to posts, tags, and series with OpenQuok</a>.</p>
```

### FAQ 4 question

```
Can I set a cover image and organization?
```

### FAQ 4 answer

```html
<p>Yes. Attach an optional cover (recommended 1000×420) from the media library. Pick an organization when your account publishes for one; personal profile is the default.</p><p>Size stills in the Dev.to photo editor. Cover rules sit with <a href="/docs/platforms/per-channel-settings">media rules by platform</a> and <a href="/docs/public-api-providers/devto">Dev.to API settings</a>.</p>
```

### FAQ 5 question

```
Can I add an article to a Dev.to series?
```

### FAQ 5 answer

```html
<p>Yes. Enter a free-text series name in Dev.to settings, or pass series in provider settings on the API or CLI. Dev.to creates the series if it does not exist yet.</p><p>See <a href="/docs/public-api-providers/devto">Dev.to API settings</a> and <a href="/docs/cli-examples/devto">Dev.to CLI examples</a>. Nothing publishes until you move the card on the kanban or approve on the approvals flow.</p>
```

### FAQ 6 question

```
Can I syndicate a post that already lives on my site?
```

### FAQ 6 answer

```html
<p>Yes. Set Canonical URL in Dev.to settings, or pass canonical in provider settings. OpenQuok sends that URL with the article so Dev.to can treat your site as the original.</p><p>See <a href="/docs/public-api-providers/devto">Dev.to API settings</a> and <a href="/docs/cli-examples/devto">Dev.to CLI examples</a>.</p>
```

### FAQ 7 question

```
Can I schedule Dev.to articles from MCP, the API, or CLI?
```

### FAQ 7 answer

```html
<p>Yes. Connect Dev.to in the dashboard with an API key first. Then use <a href="/docs/getting-started-for-mcp">MCP getting started</a>, <a href="/docs/mcp-setup-guides">MCP setup guides</a>, <a href="/docs/getting-started-for-cli">CLI getting started</a>, <a href="/docs/getting-started-for-public-api">the public API</a>, or <a href="/docs/cli-examples/devto">Dev.to CLI examples</a>. Pass title, tags, series, cover, canonical URL, and <code>article_status</code> (draft vs published on Dev.to) in provider settings.</p><p>Agent hosts can draft from chat or the terminal—for example OpenClaw + Dev.to, Grok Bot + Dev.to, or Cursor + Dev.to. The <code>openquok-core</code> skill includes JSON recipes for title/tags, Dev.to drafts, series, canonical, and org+cover—mirror them in MCP or pack copies in <a href="/tools/skill-builder">Skill Builder</a>.</p><p>Multi-channel repurpose from X Articles: <a href="/blog/how-to-write-viral-x-articles-repurpose-automation-with-grok-bot">viral X Articles repurpose guide</a>.</p>
```

### FAQ 8 question

```
Does OpenQuok show Dev.to analytics?
```

### FAQ 8 answer

```html
<p>Yes. Workspace analytics include account-level page views, reactions, and comments over 7, 30, or 90 days, plus per-article metrics for published posts.</p><p>Pull the same numbers with the analytics CLI or MCP tools after you connect Dev.to. Follow-up comments on Dev.to articles are not supported today.</p>
```

### FAQ 9 question

```
Is there a free trial for Dev.to scheduling?
```

### FAQ 9 answer

```html
<p>Yes. Connect Dev.to in the dashboard with an API key, schedule articles, and explore API and MCP access during the cloud free trial before you pick a paid plan that matches your channel and workspace limits. Plan details are on <a href="/pricing">Pricing</a>; trial rules are in the <a href="/docs/billing/cloud-trial">cloud trial guide</a>.</p><p>You can also self-host OpenQuok and follow the <a href="/docs/social-integration/devto">Dev.to integration guide</a> on your own infrastructure.</p>
```

### FAQ 10 question

```
Is the Dev.to API key stored in the browser
```

### FAQ 10 answer

```html
<p>No. You paste the key once under Add channel → Dev.to. OpenQuok does not keep it in browser storage for day-to-day scheduling.</p><p>List and connect APIs omit token fields. The server keeps a reversible copy so it can call DEV on your behalf. When INTEGRATIONS_TOKEN_ENCRYPTION_KEY (or SECURITY_SECRET) is set, that credential is stored encrypted at rest. If a key leaks, rotate it in DEV Settings → Extensions and reconnect.</p><p>Details: <a href="/docs/social-integration/devto">How OpenQuok stores the API key</a>.</p>
```

### FAQ 11 question

```
Can I schedule an unpublished draft on Dev.to?
```

### FAQ 11 answer

```html
<p>Yes—but use the right draft layer.</p><p><strong>OpenQuok draft</strong> (composer <strong>Save as draft</strong> or <code>status: draft</code> on the API) holds the row in your workspace only. Nothing is sent to Dev.to until you schedule with a due time.</p><p><strong>Dev.to draft</strong>: keep the row <strong>scheduled</strong>, set <strong>Article status</strong> to <strong>Save as draft on Dev.to</strong> (or pass <code>article_status: draft</code> / <code>published: false</code> in provider settings). At the due time OpenQuok creates the article on Dev.to as <strong>unpublished</strong>—not in public feeds. Open the post <strong>release URL</strong> after the run to edit or go live on dev.to.</p><p>Recipe: <a href="/docs/cli-examples/devto">Dev.to CLI examples — Schedule a Dev.to draft</a>. API field map: <a href="/docs/public-api-providers/devto">Dev.to provider</a>. Multi-channel repurpose: <a href="/blog/how-to-write-viral-x-articles-repurpose-automation-with-grok-bot">viral X Articles guide</a> (draft on X and Dev.to before syndication).</p>
```


---

## content (HTML source)

```html
<p>OpenQuok now supports <a href="/channels/devto">Dev.to</a> as another writing channel: connect a personal DEV Community API key, schedule technical articles, set <strong>tags and series</strong> in per-channel settings, and read <strong>page views, reactions, and comments</strong> next to your other networks.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.018620511544648277.png" alt="OpenQuok Technical Article Editor for Dev.to" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.018620511544648277.png"><p>When you repurpose a viral <strong>X Article</strong> or on-site playbook to Dev.to, use one row—unlock the Dev.to variant, set <strong>canonical</strong> to your blog, and choose <strong>Save as draft on Dev.to</strong> when agents need a native edit pass before go-live. Ladder: <a href="/blog/how-to-write-viral-x-articles-repurpose-automation-with-grok-bot">how to write viral X Articles and repurpose with Grok Bot</a>.</p><p>This is for people who already schedule social from OpenQuok—or who want an agent to draft while a human still approves on the kanban board.</p><h2>What shipped</h2><ul><li><p><strong>Dev.to connect</strong> — paste an API key from DEV Settings → Extensions. There is no operator OAuth app.</p></li><li><p><strong>Per-channel settings</strong> — title (min 2 characters), up to four tags, optional cover (1000×420), organization, canonical URL, free-text series, AI disclosure, and <strong>Article status</strong> (publish live or <strong>save as draft on Dev.to</strong> at schedule time).</p></li><li><p><strong>Analytics</strong> — account-level and per-article page views, reactions, and comments over 7, 30, or 90 days, same analytics surface as Facebook, YouTube, and X.</p></li><li><p><strong>Token encryption at rest</strong> — channel access tokens (including Dev.to keys) are stored as AES-GCM ciphertext when the server encryption key is set. List APIs still never return the secret.</p></li></ul><p>Follow-up comments on Dev.to articles are still out of scope.</p><h2>Dev.to per-channel settings in the composer</h2><p>Select Dev.to on the post row. Write markdown in the shared editor. Then open <strong>Dev.to settings</strong> (or unlock <strong>Edit content</strong> for Dev.to only when the body should differ from Global mode).</p><p>Fields you set here map 1:1 to API and CLI provider settings:</p><ul><li><p><strong>Title</strong> — required before schedule (min 2 characters).</p></li><li><p><strong>Tags</strong> — up to four tag names.</p></li><li><p><strong>Series</strong> — free-text; Dev.to creates the series if needed.</p></li><li><p><strong>Canonical URL</strong> — when the master post lives on your site.</p></li><li><p><strong>Organization</strong> and <strong>cover</strong> — optional; cover from the media library (1000×420 recommended).</p></li><li><p><strong>Article status</strong> — <strong>Publish immediately</strong> (default) or <strong>Save as draft on Dev.to</strong>. The second option is not the same as an OpenQuok workspace draft: you still schedule a due time; at run time OpenQuok creates an <strong>unpublished</strong> article on Dev.to. Open the release link to polish in the Dev.to editor, then publish there.</p></li><li><p><strong>AI disclosure</strong> — when tools assisted the draft.</p></li></ul><p>See <a href="/docs/platforms/per-channel-settings">per-channel settings</a> and <a href="/docs/public-api-providers/devto">Dev.to API settings</a> (OpenQuok draft vs scheduled vs draft on Dev.to).</p><h2>Schedule from the dashboard</h2><ol><li><p>Open a workspace → <strong>Add channel</strong> → Dev.to → paste the API key.</p></li><li><p>Compose the article. Set Dev.to title, tags, and series. Pick <strong>Save as draft on Dev.to</strong> when you want a DEV-side preview before public feeds.</p></li><li><p>Approve on kanban and schedule. Nothing runs until the due time and your approval flow allow it.</p></li></ol><p>Setup: <a href="/docs/social-integration/devto">Dev.to social integration</a>.</p><h2>Example recipes (CLI, API, MCP, agents)</h2><p>The <code>openquok-core</code> skill ships JSON recipes for each scenario below—paste the same shapes into <a href="/docs/getting-started-for-cli">CLI</a> <code>--settings</code>, <a href="/docs/getting-started-for-public-api">public API</a> <code>providerSettingsByIntegrationId</code>, or MCP <code>schedulePostTool</code>. Full commands: <a href="/docs/cli-examples/devto">Dev.to CLI examples</a>. Pack variants in <a href="/tools/skill-builder">Skill Builder</a> when you distribute the skill.</p><table class="blog-content-table" style="min-width: 75px;"><colgroup><col style="min-width: 25px;"><col style="min-width: 25px;"><col style="min-width: 25px;"></colgroup><tbody><tr><th colspan="1" rowspan="1"><p>Scenario</p></th><th colspan="1" rowspan="1"><p>Dev.to settings to set</p></th><th colspan="1" rowspan="1"><p>Doc section</p></th></tr><tr><td colspan="1" rowspan="1"><p>Markdown + title + tags</p></td><td colspan="1" rowspan="1"><p><code>title</code>, <code>tags</code> (flat or nested <code>devto</code> bucket)</p></td><td colspan="1" rowspan="1"><p><a href="/docs/cli-examples/devto">Article with title and tags</a></p></td></tr><tr><td colspan="1" rowspan="1"><p><strong>Unpublished draft on Dev.to</strong></p></td><td colspan="1" rowspan="1"><p><code>article_status: draft</code> (or <code>published: false</code>)</p></td><td colspan="1" rowspan="1"><p><a href="/docs/cli-examples/devto">Schedule a Dev.to draft</a></p></td></tr><tr><td colspan="1" rowspan="1"><p>Series entry</p></td><td colspan="1" rowspan="1"><p><code>series</code> + <code>title</code>, <code>tags</code></p></td><td colspan="1" rowspan="1"><p><a href="/docs/cli-examples/devto">Series</a></p></td></tr><tr><td colspan="1" rowspan="1"><p>Syndicate from your blog</p></td><td colspan="1" rowspan="1"><p><code>canonical</code> URL</p></td><td colspan="1" rowspan="1"><p><a href="/docs/cli-examples/devto">Canonical URL</a></p></td></tr><tr><td colspan="1" rowspan="1"><p>Org profile + cover</p></td><td colspan="1" rowspan="1"><p><code>organization</code>, <code>mainImage.path</code></p></td><td colspan="1" rowspan="1"><p><a href="/docs/cli-examples/devto">Cover image and organization</a></p></td></tr></tbody></table><h3>Schedule a Dev.to draft (CLI)</h3><p>Composer <strong>Save as draft</strong> only holds the row in OpenQuok. To land an <strong>unpublished</strong> article on Dev.to at a due time, stay <strong>scheduled</strong> and set draft status in settings:</p><pre><code class="blog-editor-code-block language-bash" data-language="bash">openquok posts:create \
  -c "## Work in progress\n\nPolish in the Dev.to editor before going live." \
  -s "2026-01-01T12:00:00Z" \
  -i "$DEVTO_ID" \
  --settings '{"title":"Draft ship notes","article_status":"draft","tags":["webdev"]}'</code></pre><h3>Series + tags (CLI)</h3><pre><code class="blog-editor-code-block language-bash" data-language="bash">openquok posts:create \
  -c "Part of an ongoing shipping-notes series." \
  -s "2026-01-01T12:00:00Z" \
  -i "$DEVTO_ID" \
  --settings '{"title":"Shipping notes — week 12","series":"Shipping notes","tags":["webdev"]}'</code></pre><p>Nested <code>devto</code> keys in <code>providerSettingsByIntegrationId</code> match the web composer. OpenClaw, Hermes, and <a href="/agents/grok-bot">Grok Bot</a> can enqueue the same payloads via MCP. Agent landing: <a href="/agents/openclaw/devto">schedule Dev.to from OpenClaw</a>.</p><h2>Analytics you can actually use</h2><p>Workspace analytics include Dev.to when the channel is connected. Use them to see which tutorials and series entries earn page views and reactions—then schedule the next part from the same calendar.</p><p>Per-article metrics stay empty until the post is <strong>live</strong> on Dev.to (queued rows and Dev.to-side drafts do not accrue public metrics yet).</p><p>Founders who ship long-form on X first often syndicate the technical variant here—see <a href="/blog/how-to-write-viral-x-articles-repurpose-automation-with-grok-bot">viral X Articles + multi-channel repurpose</a>.</p><h2>How we store the Dev.to API key</h2><p>Paste the key once in the dashboard (not in browser storage). OpenQuok keeps a reversible server copy to call DEV on your behalf. With <code>INTEGRATIONS_TOKEN_ENCRYPTION_KEY</code> (or <code>SECURITY_SECRET</code>) set, the row is ciphertext at rest. If a key leaks, rotate it in DEV Settings → Extensions and reconnect. Details: <a href="/docs/social-integration/devto">How OpenQuok stores the API key</a>.</p><h2>Try it</h2><p>Start a trial, connect Dev.to, and schedule a tagged article—or a <strong>Dev.to draft</strong>—from <a href="/channels/devto">the Dev.to scheduler page</a>, the <a href="/docs/getting-started-for-public-api">public API</a>, or the <a href="/docs/cli-examples/devto">CLI</a>.</p>
```

---

## Post-publish checklist

- [x] Live slug `schedule-devto-posts-tags-and-series-with-openquok`.
- [x] Pack synced to live (2026-12-01); cross-link to viral X repurpose guide in body.
- [x] Cover live: `0.4495060222445507.png`.
- [x] **One inline image** with live `data-storage-path` (see pack header).
- [ ] **CMS:** re-paste HTML + **FAQ #11** (Dev.to draft) and updated FAQ #2 / #7. Cross-link viral X pack when ready. Live FAQ #9 question may still show `s there` typo until fixed in CMS.
- [ ] Inline `data-storage-path` image unchanged after HTML paste.
