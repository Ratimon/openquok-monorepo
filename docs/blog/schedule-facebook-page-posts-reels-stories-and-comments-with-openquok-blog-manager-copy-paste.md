# Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok — secret-admin copy & paste

**Published:** [Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok](https://www.openquok.com/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok) (updated 2026-12-12).  
**Workflow:** secret-admin → **blog-manager** → edit existing post. Paste each fenced block into the matching field. Paste **content** into **Content → HTML source**.  
**Topic:** [Product Updates](https://www.openquok.com/blog/topic/productupdates) (`productupdates`).  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only**. Do not paste them again into `content` HTML ([web-seo-blog](../../.cursor/rules/web-seo-blog.mdc)).  
**Voice:** ASD-STE100. Short sentences. Active voice.  
**Related blog:** [How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok](/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok) — self-host Meta app setup before Page OAuth goes Live.  
**Related blog:** [Why Facebook banned my Reel Page or channel (and what to change)](/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change) — Reels volume, integrity rules, and Graph API habits.  
**Related blog:** [Schedule Social Posts from Meta Muse with OpenQuok](/blog/schedule-social-posts-from-meta-muse-with-openquok) — draft Facebook rows from Meta Muse; approve in OpenQuok.  
**Related blog:** [Schedule Social Posts from Muse Code with OpenQuok](/blog/schedule-social-posts-from-muse-code-with-openquok) — same Page queues from Muse Code MCP in the terminal.  
**Cover (live):** `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.5982277496757503.jpg` (hero only — not duplicated in `content`).  
**Inline images (3 — do not drop; live audit 2026-12-12):**

| # | Placement in body | `data-storage-path` | Alt (live) |
| --- | --- | --- | --- |
| 1 | After intro, before “What you can do today” | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.4587335499165164.png` | OpenQuok Kanban board with Facebook Page Post |
| 2 | “Queue posts on the calendar”, before link preview copy | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.30201307910829944.png` | OpenQuok Post Editor with Facebook Preview |
| 3 | “Follow-up comments”, before delay bullets | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2914041814626642.png` | Add comment in OpenQuok Comment Editor |

After any HTML paste, search `content` for `data-storage-path` — expect **exactly 3** matches (same paths as above).

---

## title

```
Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok
```

## slug

```
schedule-facebook-page-posts-reels-stories-and-comments-with-openquok
```

## description

```
Connect a Facebook Page, queue feed posts, MP4 Reels, Stories, and follow-up comments on the OpenQuok calendar or from agents. Approve every publish before it goes live.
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
team-social-managers
```

## Audience card — title

```
Team & social managers
```

## Audience card — description

```
You run a Facebook Page and need reels, stories, and comments in one calendar.
```

## Audience card — audience_type (optional)

```
In-house marketing teams and social media managers
```

---

## product.name

```
OpenQuok for Facebook Page
```

## product.description

```
Schedule Facebook Page feed posts, Reels, Stories, and follow-up comments on one calendar. Connect with Meta OAuth, draft from the dashboard or agents, and approve before publish.
```

## product.brand

```
OpenQuok
```

## product.url

```
https://www.openquok.com/channels/facebook
```

---

### FAQ 1 question

```
How do I connect a Facebook Page to OpenQuok?
```

### FAQ 1 answer

```html
<p><a href="/sign-up">Sign up for free</a>, open a workspace, and choose <strong>Add channel → Facebook Page</strong>. Complete Meta OAuth and pick the Page you manage. OpenQuok Cloud registers the Meta app for you.</p><p>See <a href="/docs/channels/connect">connect channels</a> and the <a href="/channels/facebook">Facebook Page scheduler</a>. Self-host operators follow the <a href="/docs/social-integration/facebook">self-host Facebook Page setup guide</a> and <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">Meta business verification or OpenQuok Cloud</a>.</p>
```

### FAQ 2 question

```
Can I connect my personal Facebook profile?
```

### FAQ 2 answer

```html
<p>No. OpenQuok connects to Facebook Pages you manage, not personal profiles. Meta’s Graph API supports third-party publishing to Pages. Use a Page for your brand, business, or creator presence.</p><p>See <a href="/docs/platforms">platform connect rules</a> and the <a href="/channels/facebook">Facebook Page scheduler</a>.</p>
```

### FAQ 3 question

```
Can OpenQuok post to Facebook Groups?
```

### FAQ 3 answer

```html
<p>No. OpenQuok publishes to Facebook Pages you manage via the Graph API. Meta deprecated public Group publishing APIs. Page posting is the supported path.</p><p>See <a href="/docs/platforms">platform connect rules</a> and <a href="/docs/platforms">posting rules by platform</a>. Group automation risks: <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>.</p>
```

### FAQ 4 question

```
How do I publish Facebook Reels from OpenQuok?
```

### FAQ 4 answer

```html
<p>Attach a single MP4 when composing a Facebook Page post. OpenQuok uploads it through Meta’s Page video API. Facebook surfaces eligible uploads as Reels. Caption text becomes the video description. Size cover art in the <a href="/tools/photo-editor/facebook">Facebook Photo Editor</a> before you attach media.</p><p>Read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> before you scale Reels volume. Approve every scheduled video on the calendar.</p>
```

### FAQ 5 question

```
Does OpenQuok support link previews on Facebook?
```

### FAQ 5 answer

```html
<p>Yes. Add a URL on a text-only Facebook Page post. OpenQuok passes link-preview settings supported by the integration. Link URLs are ignored when photos or video are attached.</p><p>Field shapes: <a href="/docs/public-api-providers/facebook">Facebook Page settings (API)</a> and <a href="/docs/cli-examples/facebook">Facebook CLI examples</a> (<code>facebook.url</code> or <code>url</code>).</p>
```

### FAQ 6 question

```
Can I schedule follow-up comments on Facebook?
```

### FAQ 6 answer

```html
<p>Yes. Add rows in <strong>Follow-up comments</strong>, or pass <code>facebook.replies</code> via the API or CLI. Each comment publishes as text or with one image after the delay you set. Video is not supported on follow-up comments.</p><p><strong>Stories</strong> do not support follow-up comments. See <a href="/docs/creating-posts/threads-and-comments">Threads and follow-up comments</a> and <a href="/docs/cli-examples/facebook">Facebook CLI examples</a>.</p>
```

### FAQ 7 question

```
Does OpenQuok support Facebook Stories?
```

### FAQ 7 answer

```html
<p>Yes. Set post type to <strong>Story</strong> in the composer, or pass <code>post_type: story</code> or <code>facebook.postType: story</code> via the API or CLI. Attach at least one image or MP4. Each attachment publishes as its own Story on your Page.</p><p>Link URLs and follow-up comments do not apply to Stories. See <a href="/docs/cli-examples/facebook">CLI examples — Facebook</a> and <a href="/docs/public-api-providers/facebook">Facebook Page settings (API)</a>.</p>
```

### FAQ 8 question

```
Can I schedule Facebook from MCP, the API, or CLI?
```

### FAQ 8 answer

```html
<p>Yes. Connect the Page in the dashboard first. Then use <a href="/docs/getting-started-for-mcp">MCP getting started</a>, <a href="/docs/mcp-examples/facebook">MCP examples — Facebook</a>, <a href="/docs/getting-started-for-public-api">public API</a>, <a href="/docs/public-api-providers/facebook">Facebook Page settings (API)</a>, or <a href="/docs/cli-examples/facebook">Facebook CLI examples</a>.</p><p>Agents can draft Page posts — you still approve on the kanban or calendar. Examples: <a href="/agents/openclaw/facebook">OpenClaw + Facebook</a>, <a href="/agents/grok-bot">Grok Bot + Facebook</a>, <a href="/blog/schedule-social-posts-from-meta-muse-with-openquok">Meta Muse + OpenQuok</a>. Pack recipes in the <a href="/tools/skill-builder/facebook">Facebook Skill Builder</a> when you ship <code>openquok-core</code> as a skill.</p>
```

### FAQ 9 question

```
Does Facebook support plugs like Threads?
```

### FAQ 9 answer

```html
<p>No. Facebook supports <strong>Follow-up comments</strong> in the composer. Internal plugs, cross-account plugs, and global plugs are not available on Facebook today.</p><p>Compare networks on the <a href="/docs/automations/plugs">plugs overview</a>. For Threads plugs, see <a href="/blog/schedule-meta-threads-posts-replies-and-plugs-with-openquok">Schedule Meta Threads posts, replies, and plugs with OpenQuok</a>.</p>
```

### FAQ 10 question

```
Is Facebook scheduling included in the free trial?
```

### FAQ 10 answer

```html
<p>Yes. Connect a Facebook Page in the dashboard, schedule posts and Reels, and explore API and MCP access during the cloud free trial. Plan details are on <a href="/pricing">Pricing</a>; trial rules are in the <a href="/docs/billing/cloud-trial">cloud trial guide</a>.</p>
```

### FAQ 11 question

```
Can Meta still restrict my Page when I schedule through OpenQuok?
```

### FAQ 11 answer

```html
<p>Yes. Business verification and App Review unlock OAuth publishing. They do not exempt you from spam, integrity, or automation rules.</p><p>Browser bots, Group blast tools, and high-frequency duplicate Reels can still trigger restrictions. Read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>. Self-host operators should complete <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">Meta business verification or OpenQuok Cloud</a> first. Approve every post on the OpenQuok calendar.</p>
```

---

## content (HTML source)

```html
<p>OpenQuok now supports <strong>Facebook Page</strong> scheduling. You connect a Page you manage with Meta OAuth. You queue text, photos, link previews, MP4 Reels, and Stories on the calendar. You add <strong>Follow-up comments</strong> with delays. You draft in the dashboard, the public API, the CLI, or MCP chat. You approve on the calendar or kanban before anything goes live.</p><p>This guide is for Page owners, marketing teams, and agencies who want Facebook publishing in the same approval loop as Threads, Instagram, and the rest of the stack. The product page is the <a href="/channels/facebook">Facebook Page scheduler</a>.</p><p></p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.4587335499165164.png" alt="OpenQuok Kanban board with Facebook Page Post" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.4587335499165164.png"><h2>What you can do today</h2><p>Connect a <strong>Facebook Page</strong> in a workspace. Complete Meta OAuth, then pick the Page you manage. Self-host operators follow the <a href="/docs/social-integration/facebook">Facebook Page integration guide</a>.</p><ul><li><p>Publish <strong>feed posts</strong> with up to 63,206 characters — see <a href="/docs/platforms">Posting rules by platform</a>.</p></li><li><p>Attach <strong>photos</strong> or a <strong>multi-photo carousel</strong> on feed posts.</p></li><li><p>Attach a single <strong>MP4</strong> and publish a <strong>Reel</strong> on your Page.</p></li><li><p>Set <strong>post type to Story</strong> and publish image or MP4 Stories (each attachment is its own Story).</p></li><li><p>Add an optional <strong>URL</strong> on text-only posts for link-preview cards.</p></li><li><p>Schedule <strong>Follow-up comments</strong> on feed posts and Reels — text, or text plus <strong>one image</strong> per comment. See <a href="/docs/creating-posts/threads-and-comments">Threads and comments</a>.</p></li><li><p>Track <strong>Page analytics</strong> — impressions, reactions, clicks, and video views — in the workspace dashboard.</p></li></ul><p><strong>Pages only.</strong> OpenQuok connects to Facebook Pages you manage, not personal profiles or Groups. Meta’s Graph API supports third-party publishing to Pages.</p><p><strong>Plugs.</strong> Facebook does not ship internal plugs, cross-account plugs, or global plugs today. Same-account engagement after publish uses <strong>Follow-up comments</strong> in the composer. Compare plug types on the <a href="/docs/automations/plugs">Plugs overview</a> (Threads, X, and LinkedIn cover plugs).</p><h2>Connect your Facebook Page</h2><p><a href="/sign-up">Sign up for free</a> or open an existing workspace. Choose <strong>Add channel → Facebook Page</strong>. Finish Meta OAuth and select the Page you manage.</p><p>On <strong>OpenQuok Cloud</strong>, you do not register a Meta app. OpenQuok handles that for you. Follow the <a href="/docs/channels/connect">connect channels guide</a>.</p><p>On <strong>self-hosted</strong> deployments, operators set Facebook app credentials, register redirect URIs, request Page permissions, and switch the Meta app to <strong>Live</strong> when publishing for users outside app roles. End users still connect from Add channel. Full steps: <a href="/docs/social-integration/facebook">self-host Facebook Page setup guide</a>. Operator checklist: <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">Meta business verification or OpenQuok Cloud</a>.</p><p>Instagram (Business) can share the same Meta developer app as Facebook Page.</p><h2>Meta verification, OAuth, and Reels safety</h2><p>OpenQuok publishes through Meta’s official Graph API on a <strong>Facebook Page you manage</strong>. OAuth and permissions must succeed before feed posts, Reels, or Stories can queue.</p><p>On <strong>OpenQuok Cloud</strong>, <strong>Add channel</strong> uses the operator Meta app. You skip registering your own developer app and business verification. Self-host operators who run their own Meta app should read <a href="/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok">How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok</a> before you switch the app to <strong>Live</strong>.</p><p>Reels and high-frequency video still face Page integrity rules. Graph API access does not replace human review. Read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>. Save drafts, approve on the calendar, and avoid the automation patterns Meta flags most often.</p><p>Agents can draft Facebook rows from Meta Muse or MCP. See <a href="/blog/schedule-social-posts-from-meta-muse-with-openquok">Schedule Social Posts from Meta Muse with OpenQuok</a>. You still approve every publish in OpenQuok.</p><h2>Queue posts on the calendar</h2><p>Connect Facebook Page once. Then compose like any other channel.</p><p>Write the main caption in the post editor. Stay within the Page character cap. Attach photos, an MP4 for a Reel, or switch <strong>post type</strong> to Story when you need Stories.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.30201307910829944.png" alt="OpenQuok Post Editor with Facebook Preview" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.30201307910829944.png"><p>For a <strong>link preview</strong> on a text-only post, add a URL in Settings or in the API as <code>facebook.url</code>. OpenQuok ignores the URL when photos or video are attached.</p><p>Open <strong>Follow-up comments</strong> when you want same-account replies after the main post goes live. Use <strong>Add comment</strong>. Each row has text, an optional delay, and optional <strong>one image</strong> on the reply toolbar. Video is not supported on Facebook follow-up comments.</p><blockquote id="blog-prompt-1"><p>Save as draft or move the card to Scheduled. Nothing publishes until you approve it. You can also publish now from the composer.</p></blockquote><p>Need a less machine-written caption? Use the <a href="/tools/humanizer/facebook">Facebook Humanizer</a>. For posting windows, try the <a href="/tools/best-time-to-post/facebook">Facebook Best Time to Post</a> calculator. Size stills in the <a href="/tools/photo-editor/facebook">Facebook Photo Editor</a>.</p><h2>Follow-up comments</h2><p>A Facebook Page post can have more than one part. The main post publishes first. Follow-up comments publish as <strong>comments on that post</strong> after the delays you set.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2914041814626642.png" alt="Add comment in OpenQuok Comment Editor" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2914041814626642.png"><p>Delays are short: no delay, 5 seconds, 10 seconds, 30 seconds, 1 minute, or 5 minutes. The editor shows an approximate clock from the scheduled time.</p><p>Use Follow-up comments for ordered replies on the same Page — a CTA in a second comment, a link in a later row, or an image attachment on one comment row. <strong>Stories</strong> do not support follow-up comments or link URLs.</p><p>Follow-up comments are not plugs. They live in the <strong>Follow-up comments</strong> panel, not Plug settings.</p><h2>Reels and Stories</h2><h3>Reels</h3><p>Attach a single MP4 when composing a Facebook Page post. OpenQuok uploads through Meta’s Page video API. Facebook surfaces eligible uploads as Reels. Caption text becomes the video description.</p><p>Scale Reels with approval on every row. The playbook for restrictions and safe Graph API habits is <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>.</p><h3>Stories</h3><p>Set post type to <strong>Story</strong> in the composer, or pass <code>post_type: story</code> via the API or CLI. Attach at least one image or MP4. Each attachment publishes as its own Story on your Page.</p><h2>Cross-post to other channels</h2><p>Write once in OpenQuok. Publish the same idea to Facebook, Instagram, Threads, X, LinkedIn, TikTok, YouTube, and other connected channels. Each destination gets its own caption and limits. See <a href="/channels">Supported channels</a>.</p><p>Global mode keeps one caption. Exit global mode to tailor the Facebook copy. Link previews and Facebook-only settings belong on the focused Page channel.</p><h2>CLI, API, and agents</h2><p>After the Page is connected, scripts use the workspace token. List the integration id, then schedule:</p><pre id="code-block-1" class="shiki shiki-themes github-light github-dark" style="background-color:#fff;--shiki-dark-bg:#24292e;color:#24292e;--shiki-dark:#e1e4e8" tabindex="0"><code><span class="line"><span style="color:#005CC5;--shiki-dark:#79B8FF">FB_ID</span><span style="color:#D73A49;--shiki-dark:#F97583">=</span><span style="color:#6F42C1;--shiki-dark:#B392F0">$</span><span style="color:#24292E;--shiki-dark:#E1E4E8">(openquok integrations:list </span><span style="color:#D73A49;--shiki-dark:#F97583">|</span><span style="color:#24292E;--shiki-dark:#E1E4E8"> jq </span><span style="color:#D73A49;--shiki-dark:#F97583">-</span><span style="color:#24292E;--shiki-dark:#E1E4E8">r </span><span style="color:#032F62;--shiki-dark:#9ECBFF">'.[] | select(.identifier=="facebook") | .id'</span><span style="color:#24292E;--shiki-dark:#E1E4E8">)</span></span>
<span class="line"></span>
<span class="line"><span style="color:#24292E;--shiki-dark:#E1E4E8">openquok </span><span style="color:#6F42C1;--shiki-dark:#B392F0">posts</span><span style="color:#24292E;--shiki-dark:#E1E4E8">:create \</span></span>
<span class="line"><span style="color:#D73A49;--shiki-dark:#F97583">  -</span><span style="color:#24292E;--shiki-dark:#E1E4E8">c </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"Hello from our Page!"</span><span style="color:#24292E;--shiki-dark:#E1E4E8"> \</span></span>
<span class="line"><span style="color:#D73A49;--shiki-dark:#F97583">  -</span><span style="color:#24292E;--shiki-dark:#E1E4E8">s </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"2026-09-20T09:00:00Z"</span><span style="color:#24292E;--shiki-dark:#E1E4E8"> \</span></span>
<span class="line"><span style="color:#D73A49;--shiki-dark:#F97583">  -</span><span style="color:#24292E;--shiki-dark:#E1E4E8">t schedule \</span></span>
<span class="line"><span style="color:#D73A49;--shiki-dark:#F97583">  -</span><span style="color:#24292E;--shiki-dark:#E1E4E8">i </span><span style="color:#032F62;--shiki-dark:#9ECBFF">"$FB_ID"</span></span></code></pre><p>Follow-up comments go in <code>facebook.replies</code>. Link previews use <code>url</code> or <code>facebook.url</code> on text-only posts. Stories use <code>post_type: story</code> or <code>facebook.postType: story</code>. Field reference: <a href="/docs/public-api-providers/facebook">Facebook Page Settings</a>. Recipes: <a href="/docs/cli-examples/facebook">CLI examples — Facebook</a>.</p><p>MCP clients call the same workspace. Walkthroughs: <a href="/docs/mcp-examples/facebook">MCP examples — Facebook</a>. Onboarding: <a href="/docs/getting-started-for-mcp">MCP getting started</a>.</p><p>Pack CLI recipes in the <a href="/tools/skill-builder/facebook">Facebook Skill Builder</a> when you distribute <code>openquok-core</code> as a skill. Agent hosts such as <a href="/agents/openclaw">OpenClaw</a>, <a href="/agents/hermes">Hermes</a>, and <a href="/agents/grok-bot">Grok Bot</a> can draft Page posts. You still approve. Per-channel landing: <a href="/agents/openclaw/facebook">Schedule Facebook from OpenClaw</a>.</p><p>If you already run Threads through OpenQuok, the workflow matches — see <a href="/blog/schedule-meta-threads-posts-replies-and-plugs-with-openquok">Schedule Meta Threads posts, replies, and plugs with OpenQuok</a>. Facebook adds Page feed, Reels, Stories, and link previews; it does not add plug automation.</p><h2>Analytics</h2><p>Workspace analytics include Facebook Page when the channel is connected. Track impressions, reactions, and clicks on posts. Track video views at the Page level. Then schedule more of what already works. Pull the same numbers with <code>analytics:platform</code> and <code>analytics:post</code> — see <a href="/docs/cli-usages/analytics">analytics CLI</a>.</p><h2>Try it</h2><p>Start a trial. Connect a Facebook Page. Schedule a post from the <a href="/channels/facebook">Facebook scheduler</a>. Or use the public API and CLI once the Page exists in the workspace. Plan limits are on <a href="/pricing">Pricing</a>.</p>
```

---

## Post-publish checklist

- [x] Live slug `schedule-facebook-page-posts-reels-stories-and-comments-with-openquok`.
- [x] Pack synced from live (2026-12-12); section **Meta verification, OAuth, and Reels safety** + cross-links.
- [x] Cover live: `0.5982277496757503.jpg`.
- [x] **Three inline images** with live `data-storage-path` (see pack header).
- [ ] **CMS:** paste updated `content` HTML and refreshed FAQs (#1, #3–#4, #8, **#11**).
- [ ] After HTML paste: `data-storage-path` count = **3** (paths in table above).
