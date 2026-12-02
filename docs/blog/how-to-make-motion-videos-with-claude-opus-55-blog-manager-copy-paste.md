# Motion videos with Claude Opus 5.5 + OpenQuok (secret-admin copy & paste)

**Live:** [How to Make Motion Videos With Claude Opus 5.5 and Schedule Social Posts With OpenQuok](https://www.openquok.com/blog/how-to-make-motion-videos-with-claude-opus-55-and-schedule-social-posts-with-openquok).  
**Sibling:** [Claude Faceless YouTube: Mini Documentary, Explainers, Animation](https://www.openquok.com/blog/claude-faceless-youtube-mini-documentary-explainers-animation) — weekly channel strategy; **this** post is Remotion + OpenQuok paths for one MP4.  
**Workflow:** secret-admin → **blog-manager** → posts → **Content → HTML source**. Paste fenced blocks into matching fields.  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only** ([web-seo-blog](../../.cursor/rules/web-seo-blog.mdc)).  
**Voice:** ASD-STE100. Root-relative internal links.  
**Cover:** `https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.4965816110023903.jpg`  
**Inline images (3):** Claude+TikTok `…34066119185037713.png`, Claude `…1895105392089207.png`, TikTok warm-up `…2849695354682169.jpg`.

**CMS delta (2026-12-02, live audit):** Body links already use `/agents/claude` (308 covers legacy). Production still has **“Cowork”** prose (Path B + Takeaway) and image `alt="Connect OpenQuok with Claude Cowork"`. Re-paste `content` from this pack to align copy; keep all three `data-storage-path` images.

**CMS delta (2026-12-02, building blocks):** Added internal links to `/creators/openquok/building-blocks/openquok-explainer-map-channel-studio` and `openquok-documentary-animation-documentary-studio` (plus skill docs where noted) in intro, Remotion skills, Path A, FAQ 1, FAQ 5, and Takeaway. Re-paste `content`, `faq_item 1`, and `faq_item 5` after publish.

---

## title

```
How to Make Motion Videos With Claude Opus 5.5 and Schedule Social Posts With OpenQuok
```

## slug

```
how-to-make-motion-videos-with-claude-opus-55-and-schedule-social-posts-with-openquok
```

## description

```
Claude Opus 5.5 can render short motion promos as MP4 files. This guide shows a simple build loop, what works and what fails, and how to upload and schedule the result as social posts with OpenQuok.
```

## topic

```
Educational Guides (slug: educationalguides)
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
You pair motion/video workflows with a single scheduling calendar.
```

## Audience card — audience_type (optional)

```
Marketers scheduling motion MP4 posts with Claude and OpenQuok
```

---

## product.name

```
OpenQuok - Social Scheduler
```

## product.description

```
Open-source social scheduler: upload motion MP4s, preview per channel, queue posts on a calendar, and approve drafts before publish via dashboard, CLI, or MCP.
```

## product.brand

```
OpenQuok
```

## product.url

```
https://www.openquok.com/account/calendar
```

---

## howto_name

```
Render an Opus 5.5 motion video and schedule it as a social post with OpenQuok
```

### howto_step 1 name

```
Install Remotion skills and scaffold a video project
```

### howto_step 1 text

```html
<p>In Claude Code, run <code>npx skills add remotion-dev/skills</code> and <code>npx create-video@latest</code>. Open Remotion Studio at <code>localhost:3001</code>. Use Sonnet for scaffold questions. See <a href="/agents/claude-code">Claude Code</a> for the IDE setup.</p>
```

### howto_step 2 name

```
Render promo.mp4 with Opus 5.5
```

### howto_step 2 text

```html
<p>Use <strong>Claude Sonnet</strong> to lock intro, main, and outro structure. Switch to <strong>Claude Opus 5.5</strong> when you edit one composition at a time in the Remotion project. Use 1080×1920 for vertical social. Export with <code>npx remotion render MyComposition --output promo.mp4</code>. Set High effort on Opus editing turns only, not for the full session.</p>
```

### howto_step 3 name

```
Authenticate the openquok CLI or MCP
```

### howto_step 3 text

```html
<p>Follow <a href="/docs/getting-started-for-cli">CLI getting started</a> or <a href="/docs/mcp-setup-guides/claude-code">Claude Code MCP setup</a>. Run <code>openquok integrations:list</code> or ask the agent to call <code>integrationList</code>.</p>
```

### howto_step 4 name

```
Upload the MP4 and create a post
```

### howto_step 4 text

```html
<p>Run <code>openquok upload ./promo.mp4</code>, then <code>openquok posts:create</code> with <code>-m</code> media JSON, or let the agent do both via <a href="/docs/getting-started-for-cli">openquok-core</a>. Prefer <code>-t draft</code> until you approve on the calendar.</p>
```

### howto_step 5 name

```
Approve and publish
```

### howto_step 5 text

```html
<p>Review Post Preview in the dashboard, flip draft to scheduled if needed, and publish when ready. See <a href="/docs/creating-posts/scheduling">Scheduling</a>.</p>
```

---

## faq_item 1 question

```
Do I need Remotion for Opus 5.5 motion videos?
```

## faq_item 1 answer

```html
<p>Not always. Remotion is the most reliable path for repeatable motion graphics in Claude Code. You can also ask Opus to render a one-off MP4 script. Either way, schedule the result with OpenQuok after upload. For a weekly faceless channel, read <a href="/blog/claude-faceless-youtube-mini-documentary-explainers-animation">Claude Faceless YouTube: Mini Documentary, Explainers, Animation</a> first. Map explainers: <a href="/creators/openquok/building-blocks/openquok-explainer-map-channel-studio">Explainer Map Channel Studio</a>. Documentary animation: <a href="/creators/openquok/building-blocks/openquok-documentary-animation-documentary-studio">Documentary Animation Studio</a>.</p>
```

## faq_item 2 question

```
How do I fully automate scheduling after the render?
```

## faq_item 2 answer

```html
<p>Use <code>openquok upload ./promo.mp4</code> and <code>openquok posts:create</code> in a shell script, or install <a href="/docs/getting-started-for-cli">openquok-core</a> so your agent runs those commands. With MCP only, host the MP4 on a public HTTPS URL and use <code>schedulePostTool</code> <code>attachments</code>, or combine MCP with CLI upload. See <a href="/docs/mcp-references/tools">MCP tools</a>.</p>
```

## faq_item 3 question

```
What is the file size limit for video posts?
```

## faq_item 3 answer

```html
<p>The post editor/composer accepts video up to 1 GB. On OpenQuok Cloud, use the CLI multipart upload for large MP4s instead of a small single-request API upload. Details: <a href="/docs/creating-posts/media">Media in the composer</a> and <a href="/docs/cli-usages/media-upload">CLI media upload</a>.</p>
```

## faq_item 4 question

```
Can I schedule the same motion video to multiple social channels?
```

## faq_item 4 answer

```html
<p>Yes. Select multiple channels or a <a href="/docs/channels/channel-groups">channel group</a>, attach one MP4, and tune per-channel captions in Post Preview. For team sign-off, see <a href="/blog/team-collaboration-in-openquok-workspaces-clients-and-preview-links">team collaboration and preview links</a>.</p>
```

---

## content (HTML source)

```html
<h2 id="what-you-are-building">What you are building</h2>
<p>You render a short motion MP4 with Claude Opus 5.5. You attach that file in OpenQuok. You schedule social posts to Facebook Reels. TikTok, YouTube, Instagram, LinkedIn, or other connected channels. In most cases, you need automation and integrate with your existing working workflow in order to scale your revenue.</p>
<img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.34066119185037713.png" alt="Claude + Tiktok" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.34066119185037713.png">
<p>Opus does not “generate video”, while it writes React-based animation code (often through <strong>Remotion</strong>), and exports an MP4. OpenQuok is the <strong>social scheduler</strong>: upload, per-channel preview, draft, and publish through official APIs.</p>
<p>For a full faceless YouTube week — mini documentary, explainer, map, or locked-style animation — start with <a href="/blog/claude-faceless-youtube-mini-documentary-explainers-animation">Claude Faceless YouTube: Mini Documentary, Explainers, Animation</a>. It covers format choice, niche fit, and the Monday–Sunday loop with human approval before OpenQuok schedules. Return to this article when you have one promo or episode ready to build in Remotion and attach in OpenQuok. When the hero is a place, a route, or a border, copy prompts from <a href="/creators/openquok/building-blocks/openquok-explainer-map-channel-studio">OpenQuok Explainer Map Channel Studio</a> (<a href="/docs/other-skills/openquok-explainer-map-channel-studio">skill doc</a>). For mini documentary or locked-style animation without maps, use <a href="/creators/openquok/building-blocks/openquok-documentary-animation-documentary-studio">OpenQuok Documentary Animation Studio</a> (<a href="/docs/other-skills/openquok-documentary-animation-documentary-studio">skill doc</a>).</p>
<p>If you already schedule text posts from Claude, see <a href="/blog/how-to-post-to-social-media-with-claude-fable-5-1">How to Post to Social Media with Claude Fable</a>. For harness choice (Claude Code vs other agents), see <a href="/blog/claude-vs-openai-choose-openquok-and-the-right-agent-harness">Claude vs OpenAI: Choose OpenQuok and the Right Agent Harness</a>.</p>
<p>Keep the render in <a href="/agents/claude-code">Claude Code</a> or <a href="/agents/claude">Claude</a>. <a href="/agents/claude-duet">Claude Duet</a> is Anthropic’s always-on host. Use it to queue the finished MP4, not to run Remotion Studio. Compare Duet with Dots, Grok Bot, Gemini Task, and Meta Muse in <a href="/blog/pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse">Pick Your Always-On Agent</a>. If Google Task should schedule that same file, follow <a href="/blog/how-to-post-to-social-media-with-gemini-task-argon-openquok">How to Post to Social Media with Gemini Task + Argon + OpenQuok</a> after the MP4 is on a public HTTPS URL. Vendor map and separate harness billing: <a href="/blog/pick-your-openquok-harness-openai-claude-microsoft-or-google">Pick Your OpenQuok Harness</a>.</p>
<h2 id="how-remotion-fits-claude-opus-5-5">How Remotion fits Claude Opus 5.5</h2>
<p>
<strong>Remotion</strong> is a React framework for video. Each “scene” is a composition. Code draws frames, while Remotion Studio plays them back. Then it writes an MP4.</p>
<p>
<strong>Claude Opus 5.5</strong> in <a href="/agents/claude-code">Claude Code</a> (or <a href="/agents/claude">Claude</a>) acts as the editor. It reads your repo, edits composition files, runs render commands, and fixes errors from the terminal output.</p>
<p>In <a href="/agents/claude-code">Claude Code</a>, use a cheaper model for most turns and reserve <strong>Claude Opus 5.5</strong> for editing. Use <strong>Claude Sonnet</strong> for skill install, scaffold prompts, and the first composition outline. Switch to Opus 5.5 when you edit composition files, fix terminal errors, and tune timing before export. Set model effort to High only on those Opus editing turns, not for the full session. Use <strong>Claude Haiku</strong> for short caption variants after the MP4 is ready. The faceless channel guide uses the same split for weekly episodes: <a href="/blog/claude-faceless-youtube-mini-documentary-explainers-animation">Claude Faceless YouTube: Mini Documentary, Explainers, Animation</a>.</p>
<img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.1895105392089207.png" alt="Connect OpenQuok with Claude" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.1895105392089207.png">
<p>
<strong>Agent skills</strong> teach Claude Remotion syntax so you spend less time correcting imports and APIs. In the video project directory, install the Remotion skill pack, then scaffold a project:</p>
<pre>
<code>npx skills add remotion-dev/skills
npx create-video@latest</code>
</pre>
<p>Pick the Hello World template when you are new. Remotion Studio serves at <code>localhost:3001</code>. Keep one agent instruction file per tool so Claude does not mix conflicting rules. When you outgrow a single promo composition, install the map or documentary studio skill with Copy and open the matching building block for batched episode prompts: <a href="/creators/openquok/building-blocks/openquok-explainer-map-channel-studio">Explainer Map Channel Studio</a> or <a href="/creators/openquok/building-blocks/openquok-documentary-animation-documentary-studio">Documentary Animation Studio</a>.</p>
<p>
<strong>Typical loop inside the project:</strong>
</p>
<ol>
<li>
<p>On Sonnet, plan the composition; on Opus 5.5, add or change one composition (for example 1080×1920 for vertical social).</p>
</li>
<li>
<p>Preview in Remotion Studio or let Claude run a studio check command.</p>
</li>
<li>
<p>On Opus 5.5, adjust copy, timing, or motion in small steps—one change per turn.</p>
</li>
<li>
<p>Run <code>npx remotion render --output promo.mp4</code> when the preview looks right.</p>
</li>
</ol>
<p>
<strong>Model tip.</strong> Run list steps 1 and 2 on Sonnet. Move to Opus 5.5 for steps 3 and 4. Do not leave Opus on while you only preview in Remotion Studio.</p>
<p>
<strong>What works well:</strong> terminals, typewriter text, logos, UI mockups, counters, light 3D rotation, slide-style beats.</p>
<p>
<strong>What fails often:</strong> organic characters, many simultaneous layout changes, or a full soundtrack from code alone. Write the social caption in OpenQuok (or the <a href="/tools/humanizer">Humanizer</a>) after the render.</p>
<h2 id="path-a-remotion-project-opus-recommended-for-motion-graphics-">Path A — Remotion project + Opus (recommended for motion graphics)</h2>
<p>Path A fits a one-off product or brand promo. Full faceless episodes (map explainers or documentary animation) should start from the studio building blocks above so Design DNA, style cards, and chunked renders stay consistent.</p>
<h3 id="step-1-point-claude-at-your-product">Step 1 — Point Claude at your product</h3>
<p>Open the repo or site context in Claude Code. Ask which sections would work as a 15–30 second vertical promo. Lock one concept before you ask for motion.</p>
<h3 id="step-2-build-one-composition-at-a-time">Step 2 — Build one composition at a time</h3>
<p>Plan the beat list on Sonnet. Switch to Opus 5.5 before you change files under <code>src/</code> or run render commands.</p>
<p>Use a fixed structure: intro, main content, outro. Put brand assets in <code>public/</code> and give exact paths (for example <code>public/logo.png</code>). A practical first scene is a terminal window with a typewriter line, then a logo outro.</p>
<h3 id="step-3-export-mp4">Step 3 — Export MP4</h3>
<pre>
<code>npx remotion render MyComposition --output promo.mp4</code>
</pre>
<p>Replace <code>MyComposition</code> with the id in the Remotion sidebar. Export a 9:16 file when TikTok, Reels, or Shorts are primary targets.</p>
<h2 id="path-b-opus-without-a-remotion-folder">Path B — Opus without a Remotion folder</h2>
<p>You can ask Claude on Sonnet to draft a self-contained render script in <a href="/agents/claude-code">Claude Code</a> or <a href="/agents/claude">Claude</a> desktop MCP (“1080×1920 vertical promo MP4 for …”). Switch to Opus 5.5 when you edit the script and run the final render. The same rules apply: one scene per iteration, High effort only on Opus editing turns, then save <code>promo.mp4</code> to disk for upload.</p>
<h2 id="path-c-schedule-in-the-openquok-dashboard-manual-publish-layer-">Path C — Schedule in the OpenQuok dashboard (manual publish layer)</h2>
<p>Connect channels first: <a href="/docs/channels/connect">Connect a channel</a>.</p>
<ol>
<li>
<p>Open <a href="/account">My Dashboard</a> or the <a href="/account/calendar">calendar</a> → <strong>Create Post</strong>.</p>
</li>
<li>
<p>Select channels or a <a href="/docs/channels/channel-groups">channel group</a>.</p>
</li>
<li>
<p>Upload <code>promo.mp4</code> — see <a href="/docs/creating-posts/media">Media in the composer</a> (MP4 up to 1 GB; large files are easier through the CLI multipart path).</p>
</li>
<li>
<p>Write captions; use <strong>Post Preview</strong> for crop and length warnings.</p>
</li>
<li>
<p>Choose <strong>Save as draft</strong>, <strong>Add to calendar</strong>, or <strong>Publish now</strong> — <a href="/docs/creating-posts/scheduling">Scheduling</a>.</p>
</li>
</ol>
<p>For Facebook Page video workflows, see <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok</a>.</p>
<h2 id="path-d-fully-automate-with-the-openquok-cli">Path D — Fully automate with the openquok CLI</h2>
<p>After <code>promo.mp4</code> exists on disk, the CLI can upload and schedule without opening the dashboard. Install and authenticate per <a href="/docs/getting-started-for-cli">CLI getting started</a> (device login or <code>opo_</code> token).</p>
<p>
<strong>1. List channels</strong>
</p>
<pre>
<code>openquok integrations:list</code>
</pre>
<p>
<strong>2. Upload the video</strong> (multipart for large clips)</p>
<pre>
<code>openquok upload ./promo.mp4</code>
</pre>
<p>
<strong>3. Schedule a social post</strong> (replace integration id, time, and caption)</p>
<pre>
<code>MEDIA=$(openquok upload ./promo.mp4 | jq -c '[{id: .data.id, path: .data.filePath}]')
openquok posts:create \
-c "Motion promo — link in bio." \
-s "2026-10-15T14:00:00.000Z" \
-t schedule \
-i "" \
-m "$MEDIA"</code>
</pre>
<p>Use <code>-t draft</code> instead of <code>schedule</code> when you want a kanban review first. TikTok inbox or finish-in-app flows can use <code>--note</code> per <a href="/docs/cli-usages/managing-posts">Managing posts</a>.</p>
<p>For a compose-then-queue pattern with Payload Wizard and the posting API, see <a href="/blog/social-scheduler-stack-jev-and-openquoks-posting-api">Social scheduler stack: Jev + OpenQuok's posting API</a>.</p>
<h2 id="path-e-fully-automate-with-mcp-claude-code-openquok-">Path E — Fully automate with MCP (Claude Code + OpenQuok)</h2>
<p>Connect OpenQuok MCP in Claude Code: <a href="/docs/mcp-setup-guides/claude-code">Claude Code MCP setup</a>. Overview: <a href="/docs/getting-started-for-mcp">MCP getting started</a>.</p>
<p>OpenQuok MCP exposes <code>integrationList</code>, <code>schedulePostTool</code>, and <code>uploadFromUrl</code>. Your agent still produces <code>promo.mp4</code> in the Remotion project (Path A). Then automate publishing in one of two ways:</p>
<p>
<strong>E1 — Agent runs the CLI</strong> (best for local MP4 files). Install <a href="/docs/getting-started-for-cli">openquok-core</a> so Claude can run <code>openquok upload</code> and <code>openquok posts:create</code> in the terminal. Example instruction you can paste in chat:</p>
<blockquote>
<p>Upload ./promo.mp4 with openquok, list my integrations, and create a draft post for my TikTok channel with caption "…". Do not publish until I approve on the OpenQuok calendar.</p></blockquote>
<p>
<strong>E2 — Public URL on schedulePostTool</strong> (best when the MP4 is already on HTTPS). Host the file at a public <code>https://</code> URL, then ask the agent to call <code>schedulePostTool</code> with <code>attachments</code> — OpenQuok fetches and stores the video before creating the post. Details: <a href="/docs/mcp-references/tools">MCP tool reference</a> (<code>uploadFromUrl</code> and <code>schedulePostTool</code>).</p>
<p>Terminal-first MCP scheduling without Remotion is covered for another client in <a href="/blog/schedule-social-posts-from-muse-code-with-openquok">Schedule Social Posts from Muse Code with OpenQuok</a>; the same <code>integrationList</code> → <code>schedulePostTool</code> flow applies here once the MP4 exists.</p>
<p>The same draft rule applies on other hosts. <a href="/agents/claude-duet">Claude Duet</a> can call <code>openquok-core</code> once the file is reachable. <a href="/agents/gemini">Gemini Task</a> can call <code>schedulePostTool</code> when the file is on HTTPS. Walkthroughs: <a href="/blog/pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse">Pick Your Always-On Agent</a> and <a href="/blog/how-to-post-to-social-media-with-gemini-task-argon-openquok">Gemini Task + Argon</a>. Keep the render in Claude Code.</p>
<p>Teams that need preview before approve: <a href="/blog/team-collaboration-in-openquok-workspaces-clients-and-preview-links">Team collaboration in OpenQuok: workspaces, clients, and preview links</a>.</p>
<h2 id="tiktok-and-new-accounts">TikTok and new accounts</h2>
<p>For new TikTok accounts, many creators post manually for about two weeks. Read <a href="/blog/how-to-warm-up-a-tiktok-account-to-reach-a-us-audience">How to warm up a TikTok account to reach a US audience</a> and <a href="/blog/why-my-tiktok-videos-have-low-views-and-what-to-fix-first">Why My TikTok Videos Have Low Views and What to Fix First</a>. After warm-up, schedule through OpenQuok or keep using inbox upload when you need trending audio in the app.</p>
<img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2849695354682169.jpg" alt="How to warmup tiktok account" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.2849695354682169.jpg">
<h2 id="end-to-end-flow-choose-your-path-">End-to-end flow (choose your path)</h2>
<div class="blog-table-scroll">
<table class="blog-content-table" style="min-width: 75px;">
<colgroup>
<col style="min-width: 25px;">
<col style="min-width: 25px;">
<col style="min-width: 25px;">
</colgroup>
<tbody>
<tr>
<th colspan="1" rowspan="1">
<p>Stage</p>
</th>
<th colspan="1" rowspan="1">
<p>Tool</p>
</th>
<th colspan="1" rowspan="1">
<p>OpenQuok path</p>
</th>
</tr>
<tr>
<td colspan="1" rowspan="1">
<p>Render MP4</p>
</td>
<td colspan="1" rowspan="1">
<p>Claude Sonnet for plan; Claude Opus 5.5 for Remotion edits in Claude Code</p>
</td>
<td colspan="1" rowspan="1">
<p>—</p>
</td>
</tr>
<tr>
<td colspan="1" rowspan="1">
<p>Polish caption</p>
</td>
<td colspan="1" rowspan="1">
<p>
<a href="/tools/humanizer">Humanizer</a> or composer</p>
</td>
<td colspan="1" rowspan="1">
<p>
<a href="/docs/creating-posts">Post editor</a>
</p>
</td>
</tr>
<tr>
<td colspan="1" rowspan="1">
<p>Upload + schedule</p>
</td>
<td colspan="1" rowspan="1">
<p>Dashboard, CLI, or MCP agent</p>
</td>
<td colspan="1" rowspan="1">
<p>
<a href="/account/calendar">Calendar</a> / <a href="/docs/cli-usages/media-upload">CLI upload</a> / <a href="/docs/mcp-references/tools">MCP tools</a>
</p>
</td>
</tr>
<tr>
<td colspan="1" rowspan="1">
<p>Queue from another host</p>
</td>
<td colspan="1" rowspan="1">
<p>
<a href="/agents/claude-duet">Claude Duet</a> or <a href="/agents/gemini">Gemini Task</a>
</p>
</td>
<td colspan="1" rowspan="1">
<p>
<a href="/blog/pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse">Always-on hosts</a> / <a href="/blog/how-to-post-to-social-media-with-gemini-task-argon-openquok">Gemini Task + Argon</a>
</p>
</td>
</tr>
<tr>
<td colspan="1" rowspan="1">
<p>Approve</p>
</td>
<td colspan="1" rowspan="1">
<p>You</p>
</td>
<td colspan="1" rowspan="1">
<p>Draft → scheduled → publish</p>
</td>
</tr>
</tbody>
</table>
</div>
<h2 id="takeaway">Takeaway</h2>
<p>Claude Opus 5.5 plus Remotion handles motion production in your IDE. OpenQuok handles the social layer: verified upload, per-network preview, drafts, and scheduled posts across channels.</p>
<p>Weekly faceless channels — documentary, explainer, or map series — should read <a href="/blog/claude-faceless-youtube-mini-documentary-explainers-animation">Claude Faceless YouTube: Mini Documentary, Explainers, Animation</a> first, then use this post for Remotion exports and OpenQuok scheduling. Map-led episodes: <a href="/creators/openquok/building-blocks/openquok-explainer-map-channel-studio">OpenQuok Explainer Map Channel Studio</a>. Documentary or locked animation: <a href="/creators/openquok/building-blocks/openquok-documentary-animation-documentary-studio">OpenQuok Documentary Animation Studio</a>.</p>
<p><a href="/agents/claude-code">Claude Code</a> or <a href="/agents/claude">Claude</a> desktop MCP stays the render surface. Always-on hosts only queue the export. Claude plans and OpenQuok plans are separate. See <a href="/pricing">pricing</a>.</p>
<p>
<a href="/account">Open your workspace</a> or start from <a href="/docs/creating-posts">Creating posts</a> if the composer is new to you.</p>
```
