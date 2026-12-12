# Schedule Social Posts from Meta Muse with OpenQuok — secret-admin copy & paste

**Published:** [Schedule Social Posts from Meta Muse with OpenQuok](https://www.openquok.com/blog/schedule-social-posts-from-meta-muse-with-openquok) (updated 2026-12-12).  
**Workflow:** secret-admin → **blog-manager** → edit existing post. Paste each fenced block into the matching field. Paste **content** into **Content → HTML source**.  
**Topic:** [Product Updates](https://www.openquok.com/blog/topic/productupdates) (`productupdates`).  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only**. Do not paste them again into `content` HTML ([web-seo-blog](../../.cursor/rules/web-seo-blog.mdc)).  
**Voice:** ASD-STE100. Short sentences. Active voice.  
**Related blog:** [How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok](/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok) — OAuth and verification before Muse can queue Meta channels.  
**Related blog:** [Why Facebook banned my Reel Page or channel (and what to change)](/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change) — safe Reels and Graph API habits after Facebook is connected.  
**Related blog:** [Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok](/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok) — Page feed, Reels, Stories, and follow-up comments in one calendar.  
**Related blog:** [Schedule Social Posts from Muse Code with OpenQuok](/blog/schedule-social-posts-from-muse-code-with-openquok) — terminal MCP path (`settings.json`), not the Meta Muse connector.  
**Cover (live):** `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.08344194995328358.jpg`  
**Inline images (1 — do not drop):** workspace token `…0.019894884317338546.webp`.

---

## title

```
Schedule Social Posts from Meta Muse with OpenQuok
```

## slug

```
schedule-social-posts-from-meta-muse-with-openquok
```

## description

```
OpenQuok connects to Meta Muse through a custom connector built from the public API. Draft and queue posts from chat. You approve every publish on the OpenQuok calendar or kanban.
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
marketers
```

## Audience card — title

```
Marketers
```

## Audience card — description

```
You connect Meta Muse workflows to OpenQuok publishing.
```

## Audience card — audience_type (optional)

```
Marketers scheduling from Meta Muse chat
```

---

## product.name

```
OpenQuok for Meta Muse
```

## product.description

```
Draft and schedule social posts from Meta Muse with a custom OpenQuok connector. You approve every publish on the calendar or kanban.
```

## product.brand

```
OpenQuok
```

## product.url

```
https://www.openquok.com/agents/meta-muse
```

---

## howto_name

```
How to Connect OpenQuok to Meta Muse
```

### howto_step 1 name

```
Create a workspace token
```

### howto_step 1 text

```html
<p>In OpenQuok, open <strong>Account → Settings → Developers → Access</strong>. Generate an <code>opo_…</code> programmatic token for the workspace Meta Muse should use. See <a href="/docs/getting-started-for-public-api">Public API getting started</a>.</p>
```

### howto_step 2 name

```
Ask Muse for a custom connector
```

### howto_step 2 text

```html
<p>In Meta Muse chat, ask Muse to create a connector from <code>https://www.openquok.com/api/v1/openapi.json</code>. Tell Muse not to publish until you approve. Full walkthrough: <a href="/docs/agent-setup-guides/meta-muse">Meta Muse setup guide</a>.</p>
```

### howto_step 3 name

```
Add the API key securely
```

### howto_step 3 text

```html
<p>When Muse prompts for authentication, paste the <code>opo_…</code> token into the secure credential flow. Do not paste the token into the main chat thread.</p>
```

### howto_step 4 name

```
Verify integrations
```

### howto_step 4 text

```html
<p>Ask Muse to list your connected social accounts. Confirm that channel names and IDs match OpenQuok.</p><p>Connect Facebook Page, Instagram, or Threads first with <a href="/docs/channels/connect">Connect channel</a>. Self-host path: <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">Meta business verification or OpenQuok Cloud</a>. Overview: <a href="/agents/meta-muse">Meta Muse integration</a>.</p>
```

### howto_step 5 name

```
Draft with approval
```

### howto_step 5 text

```html
<p>Ask Muse to save drafts only. Review on the OpenQuok calendar or kanban. Approve when you are ready to publish.</p><p>For Facebook Reels, read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>. Polish copy in the <a href="/tools/humanizer">Humanizer</a>.</p>
```

---

### FAQ 1 question

```
What is Meta Muse?
```

### FAQ 1 answer

```html
<p>Meta Muse is Meta's personal AI agent for everyday tasks on mobile, web, and messaging. It can build custom connectors from public APIs.</p><p>Connect OpenQuok so Muse can list channels and queue drafts. See the <a href="/agents/meta-muse">Meta Muse integration</a> and the <a href="/docs/agent-setup-guides/meta-muse">setup guide</a>.</p>
```

### FAQ 2 question

```
How is Meta Muse different from Muse Code?
```

### FAQ 2 answer

```html
<p><strong>Meta Muse</strong> is the consumer agent. It uses custom connectors and optional CLI in a Secure VM.</p><p><strong>Muse Code</strong> is a terminal coding agent that uses MCP in <code>~/.config/muse/settings.json</code>. For Muse Code, use <a href="/blog/schedule-social-posts-from-muse-code-with-openquok">Schedule Social Posts from Muse Code with OpenQuok</a> and the <a href="/docs/mcp-setup-guides/muse-code">MCP setup guide</a>.</p>
```

### FAQ 3 question

```
How do I connect OpenQuok to Meta Muse?
```

### FAQ 3 answer

```html
<p>Generate an <code>opo_…</code> token under <strong>Developers → Access</strong>. Ask Muse to build a custom connector from <code>openquok.com/api/v1/openapi.json</code>. Store the token in Muse secure credentials.</p><p>Details: <a href="/docs/agent-setup-guides/meta-muse">Meta Muse agent setup guide</a>. Connect Meta channels in OpenQuok with <a href="/docs/channels/connect">Connect channel</a> before Muse lists Facebook or Instagram accounts.</p>
```

### FAQ 4 question

```
Does Meta Muse publish without approval?
```

### FAQ 4 answer

```html
<p>Only if you ask Muse to publish now. Save drafts by default. Review on the OpenQuok calendar or kanban, then approve.</p>
```

### FAQ 5 question

```
Do I need openquok-core for Meta Muse?
```

### FAQ 5 answer

```html
<p>No for the custom connector path. Muse talks to OpenQuok through the API contract.</p><p>You can add the CLI and <code>SKILL.md</code> in the Secure VM when you want shell workflows. Assemble recipes in <a href="/tools/skill-builder">Skill Builder</a> if you take that path. Muse Code users still use MCP, not this connector path.</p>
```

### FAQ 6 question

```
Why use OpenQuok if Meta Business Suite can schedule posts?
```

### FAQ 6 answer

```html
<p>Business Suite is Meta-only and UI-first. OpenQuok connects Meta channels plus LinkedIn, X, TikTok, YouTube, and others in one workspace. Muse drafts from chat. You approve on OpenQuok before publish.</p><p>Use Business Suite for Meta-only UI work. Use OpenQuok for cross-channel scheduling and agents. See <a href="/docs/channels/connect">Connect channel</a>.</p>
```

### FAQ 7 question

```
Do I need Meta business verification to schedule Facebook from Meta Muse?
```

### FAQ 7 answer

```html
<p>Meta Muse queues posts through OpenQuok only after Facebook Page, Instagram, or Threads is connected on your workspace.</p><p>On OpenQuok Cloud, use <strong>Add channel</strong> and Meta OAuth with the operator app. Self-host with your own developer app: read <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok</a>.</p><p>After Facebook is live, follow <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> when Muse drafts Reels or high-volume campaigns.</p>
```

---

## content (HTML source)

```html
<p>Meta Muse is an <strong>agentic</strong> assistant. It can run tasks in the background after you close the app. It can also call connected services when you give it permission.</p><p>Social work matches that model. List channels. Check limits. Attach media. Save drafts. Muse can handle several steps in one conversation.</p><p>OpenQuok adds the approval step. Muse can draft and queue. You publish from the calendar or kanban when the copy is right.</p><h2>Meta Muse is not Muse Code</h2><p><strong>Meta Muse</strong> is the consumer product on <a href="https://ai.meta.com/muse" rel="noopener noreferrer nofollow" target="_blank">Meta Muse</a>. It uses custom connectors and a Secure VM for tools.</p><p><strong>Muse Code</strong> is Meta's terminal coding agent. It uses MCP in <code>~/.config/muse/settings.json</code>. That path is different.</p><p>If you use Muse Code in the terminal, read <a href="/blog/schedule-social-posts-from-muse-code-with-openquok">Schedule Social Posts from Muse Code with OpenQuok</a> and the <a href="/docs/mcp-setup-guides/muse-code">Muse Code MCP setup guide</a>. This post is for consumer Meta Muse only.</p><h2>Why OpenQuok when Meta Business Suite can schedule?</h2><p>Meta Business Suite is strong for Meta-owned surfaces. You can schedule Facebook Page posts and Instagram content inside Meta's tools. If you only publish to Meta and you always work in that UI, Business Suite may be enough.</p><p>OpenQuok fits a different job: <strong>one approval workflow across every channel you connect</strong>, with agents and APIs in the loop.</p><h3>One workspace, not one vendor</h3><p>Business Suite stays inside Meta. OpenQuok connects Facebook Page, Instagram, Threads, and also LinkedIn, X, TikTok, YouTube, and other channels in the same workspace. You tailor copy per network. You approve once on the calendar or kanban.</p><h3>Agents draft. You publish.</h3><p>Business Suite expects clicks in composer screens. Meta Muse plus OpenQuok lets you <strong>describe the post in chat</strong>. Muse calls the connector. You still review every draft before it goes live.</p><h3>API and CLI for the rest of the stack</h3><p>Business Suite does not expose your schedule to your repo or custom agents. OpenQuok adds a public API, CLI, and MCP on the same workspace token. Marketing can use the dashboard. You can wire the same channels into Muse, Cursor, or your own app.</p><h3>When to use both</h3><p>Many teams keep Business Suite for Meta-native reporting. They use OpenQuok when they need <strong>cross-channel drafts</strong>, <strong>agent-driven queues</strong>, or <strong>one place to approve</strong> before anything publishes. Connect Meta channels in OpenQuok with <a href="/docs/channels/connect">Connect channel</a>.</p><h2>Facebook Page OAuth and Reels from Muse</h2><p>Meta Muse can queue Facebook Page, Instagram, and Threads drafts only after those channels exist in your OpenQuok workspace. The Muse connector does not replace Meta OAuth for Page and profile access.</p><p>If you run your own Meta developer app, read <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok</a> before you wire Facebook, Instagram, or Threads into the same workspace Muse uses.</p><p>When Muse drafts Reels or multi-network launches, Meta still applies Page integrity and spam rules. Read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>. Save drafts from chat. Approve each publish on the OpenQuok calendar or kanban.</p><h2>Custom connector, not a Muse Code MCP file</h2><p>Consumer Meta Muse can create a <strong>custom connector</strong> when a service publishes an OpenAPI document. OpenQuok exposes:</p><pre id="code-block-1" class="shiki shiki-themes github-light github-dark" style="background-color:#fff;--shiki-dark-bg:#24292e;color:#24292e;--shiki-dark:#e1e4e8" tabindex="0"><code><span class="line"><span style="color:#6F42C1;--shiki-dark:#B392F0">https</span><span style="color:#24292E;--shiki-dark:#E1E4E8">:</span><span style="color:#6A737D;--shiki-dark:#6A737D">//www.openquok.com/api/v1/openapi.json</span></span></code></pre><p>You do not edit <code>settings.json</code> for this path. Muse reads the contract and stores your API key in its <strong>secure credential</strong> flow.</p><p>That differs from agent hosts such as OpenClaw, Hermes, or ThinkRail, which often use the CLI skill. It also differs from Muse Code, which registers MCP servers in the terminal. See <a href="/docs/agent-setup-guides">Agent setup guides</a> and <a href="/agents">all agent integrations</a>.</p><h2>What you need</h2><ul><li><p>A Meta Muse account on a supported device or region.</p></li><li><p>An OpenQuok workspace with at least one channel connected. On OpenQuok Cloud, use <a href="/docs/channels/connect">Connect channel</a> in the app.</p></li><li><p>A programmatic token (<code>opo_…</code>) from <strong>Developers → Access</strong>.</p></li></ul><h2>Connect OpenQuok to Meta Muse</h2><h3>Generate a workspace token</h3><p>In OpenQuok, open <strong>Account → Settings → Developers → Access</strong>. Create an OAuth app if prompted. Generate an <code>opo_…</code> token.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.019894884317338546.webp" alt="Generate an OpenQuok workspace token" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.019894884317338546.webp"><h3>Ask Muse to build the connector</h3><p>In Meta Muse chat, send a prompt like this:</p><blockquote id="blog-prompt-1"><p>Create a custom connector for OpenQuok using https://www.openquok.com/api/v1/openapi.json. Do not publish anything yet. First list my connected social accounts and the available scheduling operations.</p></blockquote><p>When Muse asks for authentication, paste your <code>opo_…</code> token into the <strong>secure credential</strong> prompt. Do not paste the token into the main chat thread.</p><p>Full walkthrough: <a href="/docs/agent-setup-guides/meta-muse">Meta Muse setup guide</a>.</p><h3>Optional: CLI and SKILL.md in the Secure VM</h3><p>Muse can run a terminal inside its Secure VM. You can install <code>@openquok/auto-cli</code> and fetch <code>openquok-core</code> there when you want shell-based scheduling beside the connector. Steps are in the setup guide.</p><h3>Verify before you schedule</h3><p>Start a fresh Muse session after the connector is saved. Ask:</p><blockquote id="blog-prompt-2"><p>List my connected social media accounts.</p></blockquote><p>Muse should return channel names and IDs from OpenQuok.</p><h2>Draft and schedule from the same conversation</h2><p>Ask Muse to use the OpenQuok connector instead of copying captions into other apps. Examples: <a href="/docs/mcp-examples">MCP examples</a> (same tools apply through the API).</p><h3>One draft per network</h3><blockquote id="blog-prompt-3"><p>Rewrite this launch note for LinkedIn, X, and Facebook. Stay under each platform limit. Save each version as a draft in OpenQuok for tomorrow 10am in my workspace timezone. Do not publish.</p></blockquote><p>If copy sounds machine-written, try the <a href="/tools/humanizer">Humanizer</a>. For a first time slot, try <a href="/tools/best-time-to-post">Best Time to Post</a>.</p><h3>Save as draft. You publish.</h3><p>Tell Muse to save a <strong>draft</strong> unless you already checked the copy in chat. Open the calendar or kanban. Edit if needed. Then approve.</p><h2>Prompts that work</h2><blockquote id="blog-prompt-4"><p>Schedule a post to LinkedIn for Friday at 2pm UTC: Shipping a small update on what we learned this week. Save as draft.</p></blockquote><blockquote id="blog-prompt-5"><p>Queue my launch announcement on Facebook, Instagram, and Threads — attach the hero image and set it for tomorrow at 9am. Save as drafts only.</p></blockquote><blockquote id="blog-prompt-6"><p>What performed best on my channels over the last 7 days? Then draft a follow-up for my top channel next Tuesday 9am workspace time.</p></blockquote><h2>Also using Muse Code, ThinkRail, or ChatGPT?</h2><p>The same OpenQuok workspace works with Muse Code, ChatGPT, Claude Code, Codex, and Warp. Pick the guide that matches the product you use. Plan limits: <a href="/pricing">Pricing</a>.</p>
```

---

## Post-publish checklist

- [x] Live slug `schedule-social-posts-from-meta-muse-with-openquok`.
- [x] Pack synced from live (2026-12-12); new section **Facebook Page OAuth and Reels from Muse** with cross-links.
- [x] Cover live: `0.08344194995328358.jpg`.
- [x] **One inline image** with live `data-storage-path` (see pack header).
- [ ] **CMS:** paste updated `content` HTML and **FAQ #7** (and refreshed HowTo steps 4–5 if accordion lags).
- [ ] Inline `data-storage-path` image unchanged after HTML paste.
