# Schedule Social Posts from Muse Code with OpenQuok — secret-admin copy & paste

**Published:** [Schedule Social Posts from Muse Code with OpenQuok](https://www.openquok.com/blog/schedule-social-posts-from-muse-code-with-openquok) (updated 2026-12-12).  
**Workflow:** secret-admin → **blog-manager** → edit existing post. Paste each fenced block into the matching field. Paste **content** into **Content → HTML source**.  
**Topic:** [Product Updates](https://www.openquok.com/blog/topic/productupdates) (`productupdates`).  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only**. Do not paste them again into `content` HTML ([web-seo-blog](../../.cursor/rules/web-seo-blog.mdc)).  
**Voice:** ASD-STE100. Short sentences. Active voice.  
**Related blog:** [Schedule Social Posts from Meta Muse with OpenQuok](/blog/schedule-social-posts-from-meta-muse-with-openquok) — consumer Muse custom connector (not this MCP path).  
**Related blog:** [How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok](/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok) — self-host Meta OAuth before Muse Code can list Facebook or Instagram.  
**Related blog:** [Why Facebook banned my Reel Page or channel (and what to change)](/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change) — Reels and Graph API habits from MCP drafts.  
**Related blog:** [Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok](/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok) — Page composer features Muse Code queues through MCP.  
**Cover (live):** `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.27464370286956996.jpg` (hero only — not duplicated in `content`).  
**Inline images (3 — do not drop; live audit 2026-12-12):**

| # | Placement in body | `data-storage-path` | Alt (live) |
| --- | --- | --- | --- |
| 1 | After intro, before “Muse Code is not Meta Muse” | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.37716981958023343.png` | Run social media on auto-pilot with Muse Code + OpenQuok |
| 2 | “Why OpenQuok when Meta Business Suite…”, before “OpenQuok fits a different job” | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2773922083383583.png` | Meta Business Suite |
| 3 | “Connect OpenQuok MCP → Generate a workspace token”, before Muse settings | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.019894884317338546.webp` | Generate an OpenQuok workspace token |

After any HTML paste, search `content` for `data-storage-path` — expect **exactly 3** matches (same paths as above).

---

## title

```
Schedule Social Posts from Muse Code with OpenQuok
```

## slug

```
schedule-social-posts-from-muse-code-with-openquok
```

## description

```
OpenQuok connects to Meta Muse Code over MCP. Draft and queue posts from the terminal with Muse Spark. One approval workflow across Meta and other channels — beyond Meta Business Suite alone.
```

## topic

```
Product Updates (slug: productupdates)
```

## reading_time_minutes

```
6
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
You build with Muse Code and automate posts via OpenQuok.
```

## Audience card — audience_type (optional)

```
Developers
```

---

## product.name

```
OpenQuok for Muse Code
```

## product.description

```
Draft and schedule social posts from Meta Muse Code over MCP. Muse Spark handles multi-step agent work. You approve every publish on the calendar or kanban.
```

## product.brand

```
OpenQuok
```

## product.url

```
https://www.openquok.com/agents/muse-code
```

---

### FAQ 1 question

```
What is Muse Code?
```

### FAQ 1 answer

```html
<p>Muse Code is Meta’s terminal coding agent. It plans, edits, and runs commands in a repo with approvals and sandboxing.</p><p>Connect OpenQuok MCP to list channels and queue drafts from the same session. See the <a href="/agents/muse-code">Muse Code integration</a> and <a href="/docs/mcp-setup-guides/muse-code">setup guide</a>.</p>
```

### FAQ 2 question

```
How is Muse Code different from Meta Muse?
```

### FAQ 2 answer

```html
<p>Muse Code is Meta's terminal coding agent. It uses MCP in <code>~/.config/muse/settings.json</code>.</p><p>Meta Muse is the consumer personal agent. It uses a custom connector from the public API. See <a href="/blog/schedule-social-posts-from-meta-muse-with-openquok">Schedule Social Posts from Meta Muse with OpenQuok</a> and the <a href="/docs/mcp-setup-guides/muse-code">Muse Code MCP setup guide</a>.</p>
```

### FAQ 3 question

```
How do I connect OpenQuok to Muse Code?
```

### FAQ 3 answer

```html
<p>Generate an <code>opo_…</code> token under <strong>Developers → Access</strong>. Add the <code>openquok</code> server to <code>~/.config/muse/settings.json</code> with <code>schema_version: 1</code> and <code>streamable_http</code>.</p><p>Restart Muse Code and ask: <em>List my connected social media accounts</em>. Connect Meta channels in OpenQuok first with <a href="/docs/channels/connect">Connect channel</a>. Details: <a href="/docs/mcp-setup-guides/muse-code">Muse Code MCP setup</a>.</p>
```

### FAQ 4 question

```
Does Muse Code use Muse Spark 1.3?
```

### FAQ 4 answer

```html
<p>Muse Code runs on the Muse Spark family. Meta lists Muse Spark 1.3 as the latest generation for agentic coding. Your account may show a specific build depending on tier.</p><p>OpenQuok MCP setup does not change when the model string updates.</p>
```

### FAQ 5 question

```
Why use OpenQuok if Meta Business Suite can schedule posts?
```

### FAQ 5 answer

```html
<p>Business Suite is Meta-only and UI-first. OpenQuok connects Meta channels plus LinkedIn, X, TikTok, YouTube, and others in one workspace. Muse Code and other MCP clients draft from the terminal. You approve on the OpenQuok calendar or kanban before publish.</p><p>Use Business Suite for Meta-only UI work. Use OpenQuok when you need cross-channel scheduling, agents, or API access. See <a href="/docs/channels/connect">Connect channel</a> and <a href="/agents/muse-code">Muse Code + OpenQuok</a>. Facebook Page features: <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Facebook Page scheduling with OpenQuok</a>.</p>
```

### FAQ 6 question

```
Do I need openquok-core?
```

### FAQ 6 answer

```html
<p>No. Muse Code talks to OpenQuok over MCP, so <code>openquok-core</code> is optional.</p><p>Add the skill if you want advanced CLI workflows — custom recipes, Skill Builder packs, or the same <code>SKILL.md</code> you use on OpenClaw, Hermes, or ThinkRail. Assemble recipes in <a href="/tools/skill-builder">Skill Builder</a> when you take that path.</p>
```

### FAQ 7 question

```
Does Muse Code publish without approval?
```

### FAQ 7 answer

```html
<p>Only if you ask it to publish now. Save drafts by default. Review on the OpenQuok calendar or kanban, then approve.</p>
```

### FAQ 8 question

```
How is Muse Code different from Cursor or Claude Code?
```

### FAQ 8 answer

```html
<p>Muse Code is terminal-first and Meta-hosted. Cursor and Claude Code are editor-first MCP clients. All can use the same OpenQuok token.</p><p>Browse <a href="/agents">MCP integrations</a>.</p>
```

### FAQ 9 question

```
Can Meta still restrict my Page when Muse Code schedules through OpenQuok?
```

### FAQ 9 answer

```html
<p>Yes. OAuth and App Review do not exempt you from spam, integrity, or automation rules.</p><p>Read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>. Self-host operators: <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">Meta business verification or OpenQuok Cloud</a>. Queue Page posts with human approval — <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Facebook Page scheduling with OpenQuok</a>.</p>
```

---

## content (HTML source)

```html
<p>OpenQuok now connects to <strong>Muse Code</strong> over MCP. Run Meta's terminal coding agent in a trusted repo. Ask it to list channels, draft captions, and queue posts. You review and approve on the OpenQuok calendar or kanban. Nothing goes live on autopilot.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.37716981958023343.png" alt="Run social media on auto-pilot with Muse Code + OpenQuok" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.37716981958023343.png"><p>Usecases: <a href="/agents/muse-code">Muse Code + OpenQuok</a>. Setup: <a href="/docs/mcp-setup-guides/muse-code">Muse Code MCP setup</a>. Token and snippet: <a href="/docs/getting-started-for-mcp/setup">MCP client setup</a>.</p><h2>Muse Code is not Meta Muse</h2><p><strong>Muse Code</strong> is Meta's developer terminal agent. You run <code>muse</code> in a project directory and add MCP servers in <code>~/.config/muse/settings.json</code>.</p><p><strong>Meta Muse</strong> is Meta's consumer personal agent on mobile, web, and messaging. It builds <strong>custom connectors</strong> from a public OpenAPI document. It does not use this MCP file.</p><p>If you use consumer Muse, follow <a href="/blog/schedule-social-posts-from-meta-muse-with-openquok">Schedule Social Posts from Meta Muse with OpenQuok</a> and the <a href="/docs/agent-setup-guides/meta-muse">Meta Muse setup guide</a>. This post is for Muse Code only.</p><h2>Why Muse Code fits social scheduling</h2><p>Most terminal agents stop at code edits. Muse Code is built for longer jobs. It keeps context, calls tools, and finishes a sequence. That matches social work: list integrations, check limits, attach media, save drafts.</p><p>Muse Code runs on <strong>Muse Spark</strong>, Meta's coding model family. The latest generation is <strong>Muse Spark 1.3</strong>. It is tuned for agentic work across large repos — planning, edits, validation, and parallel subagents. For social posts, one session can cover multiple channels without copy-paste into five apps.</p><p>OpenQuok adds the human gate. The agent can draft and queue. You publish.</p><h2>Why OpenQuok when Meta Business Suite can schedule?</h2><p>Meta Business Suite is strong for Meta-owned surfaces. You can schedule Facebook Page posts and Instagram content in one Meta tool. If you only publish to Meta and you always work inside Meta's UI, Business Suite may be enough.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2773922083383583.png" alt="Meta Business Suite" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2773922083383583.png"><p>OpenQuok fits a different job: <strong>one approval workflow across every channel you connect</strong>, with agents and APIs in the loop.</p><h3>One workspace, not one vendor</h3><p>Business Suite stays inside Meta. OpenQuok connects Facebook Page, Instagram, Threads, and also LinkedIn, X, TikTok, YouTube, and other channels in the same workspace. You write once. You tailor per network. You approve once on the <a href="/pricing">calendar or kanban</a>. You do not split the same launch across Meta Suite, LinkedIn, and X by hand.</p><p>For Facebook Page feed, Reels, Stories, and follow-up comments, OpenQuok uses Meta's Graph API with the same human gate. See <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Facebook Page scheduling with OpenQuok</a>.</p><h3>Agents draft. You publish.</h3><p>Business Suite expects you to click through composer screens. Muse Code + OpenQuok MCP lets you <strong>describe the post in the terminal</strong>. The agent calls <code>integrationList</code>, <code>schedulePostTool</code>, and related tools. You still review every draft before it goes live. That matches how teams already ship code from Muse Code — social becomes another tool call, not another tab.</p><h3>API, CLI, and MCP for the rest of the stack</h3><p>Business Suite does not expose your schedule to your repo, CI, or custom agents. OpenQuok adds a <a href="/docs/getting-started-for-public-api">public API</a>, <a href="/docs/getting-started-for-cli">CLI</a>, and <a href="/docs/getting-started-for-mcp">MCP</a> on the same workspace token. Marketing can use the dashboard. Engineering can wire the same channels into Muse Code, Cursor, or your own app.</p><h3>When to use both</h3><p>Many teams keep Business Suite for Meta-native reporting or ad-linked workflows. They use OpenQuok when they need <strong>cross-channel drafts</strong>, <strong>agent-driven queues</strong>, or <strong>one place to approve</strong> before anything publishes. Connect Meta channels in OpenQuok with <a href="/docs/channels/connect">Connect channel</a> — on OpenQuok Cloud you do not register a Meta developer app yourself.</p><h2>Meta verification, OAuth, and Reels safety</h2><p>Muse Code calls OpenQuok MCP only after Facebook Page, Instagram, or Threads exists on your workspace. That step uses Meta OAuth — not the MCP server entry alone.</p><p>On <strong>OpenQuok Cloud</strong>, <strong>Add channel</strong> uses the operator Meta app. You skip your own developer app and business verification. Self-host operators who run their own Meta app should read <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok</a> before you switch the app to <strong>Live</strong>.</p><p>When Muse Code queues Facebook Reels or multi-network launches, Meta still applies Page integrity rules. Read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>. Save drafts from the terminal. Approve every publish on the OpenQuok calendar or kanban.</p><p>Page feed, Reels, Stories, and follow-up comments: <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok</a>.</p><h2>MCP in Muse Code, not a skill zip</h2><p>Muse Code is an MCP client. You declare remote servers in <code>~/.config/muse/settings.json</code>. OpenQuok uses <code>streamable_http</code> on <code>/mcp</code>. You do not install <code>openquok-core</code> for this path.</p><p>That differs from agent hosts such as <a href="/agents/openclaw">OpenClaw</a>, <a href="/agents/hermes">Hermes</a>, <a href="/agents/meta-muse">Meta Muse</a>, or <a href="/agents/thinkrail">ThinkRail</a>, which use a custom connector, the CLI skill, or both. Many teams pair Muse Code with an editor client such as <a href="/agents/cursor">Cursor</a> on the same workspace. See <a href="/agents">all agent and MCP integrations</a>.</p><h2>What you need</h2><ul><li><p>Muse Code installed and authenticated (<code>muse</code> in a trusted project directory).</p></li><li><p>An OpenQuok workspace with at least one channel connected. On OpenQuok Cloud, use <a href="/docs/channels/connect">Connect channel</a> in the app.</p></li><li><p>A programmatic token (<code>opo_…</code>) from Developers → Access.</p></li></ul><h2>Connect OpenQuok MCP</h2><h3>Generate a workspace token</h3><p>In OpenQuok, open Account → Settings → Developers → Access. Create an OAuth app if prompted. Generate an <code>opo_…</code> token.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.019894884317338546.webp" alt="Generate an OpenQuok workspace token" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.019894884317338546.webp"><h3>Add the server to Muse settings</h3><p>Edit <code>~/.config/muse/settings.json</code>. Set <code>schema_version</code> to <code>1</code>. Add <code>openquok</code> under <code>mcp_servers</code> with <code>streamable_http</code> transport.</p><p>Authorization header (recommended):</p><pre id="code-block-1" class="shiki shiki-themes github-light github-dark" style="background-color:#fff;--shiki-dark-bg:#24292e;color:#24292e;--shiki-dark:#e1e4e8" tabindex="0"><code><span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">{</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">  "schema_version"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#005CC5;--shiki-dark:#79B8FF">1</span><span style="color:#24292E;--shiki-dark:#E1E4E8">,</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">  "mcp_servers"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: {</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">    "openquok"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: {</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">      "transport"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"streamable_http"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">,</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">      "url"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"https://api.openquok.com/mcp"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">,</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">      "headers"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: {</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">        "Authorization"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"Bearer opo_your_programmatic_token"</span></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">      },</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">      "mode"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"optional"</span></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">    }</span></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">  }</span></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">}</span></span></code></pre><p>Or put the token in the URL:</p><pre id="code-block-2" class="shiki shiki-themes github-light github-dark" style="background-color:#fff;--shiki-dark-bg:#24292e;color:#24292e;--shiki-dark:#e1e4e8" tabindex="0"><code><span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">{</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">  "schema_version"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#005CC5;--shiki-dark:#79B8FF">1</span><span style="color:#24292E;--shiki-dark:#E1E4E8">,</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">  "mcp_servers"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: {</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">    "openquok"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: {</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">      "transport"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"streamable_http"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">,</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">      "url"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"https://api.openquok.com/mcp/opo_your_programmatic_token"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">,</span></span>
<span class="line"><span style="color:#032F62;--shiki-dark:#9ECBFF">      "mode"</span><span style="color:#24292E;--shiki-dark:#E1E4E8">: </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"optional"</span></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">    }</span></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">  }</span></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">}</span></span></code></pre><p>Select <strong>Muse Code</strong> on Developers → Access to copy a filled snippet. Full walkthrough: <a href="/docs/mcp-setup-guides/muse-code">Muse Code MCP setup</a>.</p><h3>Restart and verify</h3><p>Start a fresh Muse Code session. Ask:</p><blockquote id="blog-prompt-1"><p>List my connected social media accounts</p></blockquote><p>Muse Code should call <code>integrationList</code> and return channel names and IDs. Connect Meta channels first with <a href="/docs/channels/connect">Connect channel</a>. Self-host: <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">Meta business verification or OpenQuok Cloud</a>. Tool reference: <a href="/docs/mcp-references/tools">MCP tools</a>.</p><h2>Draft and schedule from the same session</h2><p>Ask Muse Code to call OpenQuok tools instead of moving captions into other apps. Workflows: <a href="/docs/mcp-examples">MCP examples</a>.</p><h3>One draft per network</h3><blockquote id="blog-prompt-2"><p>Rewrite this launch note for LinkedIn, X, and Facebook. Stay under each platform limit. Save each version as a draft in OpenQuok for tomorrow 10am in my workspace timezone. Do not publish.</p></blockquote><p>For Facebook Page feed posts, Reels, Stories, and follow-up comments, see <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok</a>.</p><p>Before you scale Reels from MCP, read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>.</p><p>If copy still sounds machine-written, use the <a href="/tools/humanizer">Humanizer</a>. For a first time slot, try <a href="/tools/best-time-to-post">Best Time to Post</a>.</p><h3>Save as draft. You publish.</h3><p>Tell Muse Code to save a <strong>draft</strong> unless you already checked the copy in chat. Open the calendar or kanban. Edit if needed. Then approve.</p><h2>Muse Spark 1.3 and Muse Code</h2><p>Muse Spark 1.3 is the newest Muse Spark generation for agentic coding. Muse Code is the harness: terminal UI, approvals, sandbox, subagents, and MCP. OpenQuok supplies the social tools. Your tier may show a specific build string on your account; connector steps stay the same.</p><h2>Prompts that work</h2><blockquote id="blog-prompt-3"><p>Schedule a post to LinkedIn for Friday at 2pm UTC: Shipping a small update on what we learned this week. Save as draft.</p></blockquote><blockquote id="blog-prompt-4"><p>Queue my launch announcement on Facebook, Instagram, and Threads — attach the hero image and set it for tomorrow at 9am. Save as drafts only.</p></blockquote><blockquote id="blog-prompt-5"><p>What performed best on my channels over the last 7 days? Then draft a follow-up for my top channel next Tuesday 9am workspace time.</p></blockquote><h2>Also using Meta Muse, ThinkRail, Claude Code, or ChatGPT?</h2><p>The same workspace works with <a href="/agents/meta-muse">Meta Muse</a>, <a href="/agents/chatgpt">ChatGPT</a>, <a href="/agents/claude-code">Claude Code</a>, <a href="/agents/codex">Codex</a>, and <a href="/agents/warp">Warp</a>. For the consumer Muse app, see <a href="/blog/schedule-social-posts-from-meta-muse-with-openquok">Schedule Social Posts from Meta Muse with OpenQuok</a>. For git worktrees and the skill path, see <a href="/blog/schedule-social-posts-from-thinkrail-with-openquok">Schedule Social Posts from ThinkRail with OpenQuok</a>. Plan limits: <a href="/pricing">Pricing</a>.</p>
```

---

## Post-publish checklist

- [x] Live slug `schedule-social-posts-from-muse-code-with-openquok`.
- [x] Pack synced from live (2026-12-12); section **Meta verification, OAuth, and Reels safety** + cross-links.
- [x] Cover live: `0.27464370286956996.jpg`.
- [x] **Three inline images** with live `data-storage-path` (see table above).
- [ ] **CMS:** paste updated `content` HTML and refreshed FAQs (**#3**, **#5**, **#9**).
- [ ] After HTML paste: `data-storage-path` count = **3**.
