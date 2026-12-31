# Label AI content on each channel in OpenQuok — secret-admin copy & paste

**Published:** [How to label post as AI-made on each channel in OpenQuok](https://www.openquok.com/blog/how-to-label-post-as-ai-made-on-each-channel-in-openquok) (2026-12-31).  
**Workflow:** secret-admin → **blog-manager** → **edit existing post**. Paste each fenced block into the matching field. Paste **content** into **Content → HTML source**.  
**Topic:** [Feature Walkthroughs by Use Case](https://www.openquok.com/blog/topic/featurewalkthroughsbyusecase) (`feature-walkthroughs-by-use-case`, id `d5f7a000-0000-4000-a000-000000000203`).  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only**. Do not paste them again into `content` HTML ([web-seo-blog](../../.cursor/rules/web-seo-blog.mdc)).  
**Voice:** ASD-STE100. Short sentences. Active voice.  
**Related blog:** [Best Buffer alternatives for teams that approve AI content before posting](https://www.openquok.com/blog/best-buffer-alternatives-for-teams-that-approve-ai-content-before-posting) — approval before publish when agents draft copy.  
**Related blog:** [Why Facebook banned my Reel Page or channel](https://www.openquok.com/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change) — labels, volume, and Graph API habits on Meta Pages.  
**Related blog:** [Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok](https://www.openquok.com/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok).  
**Related blog:** [Claude Faceless YouTube](https://www.openquok.com/blog/claude-faceless-youtube-mini-documentary-explainers-animation) (**Live OK** 2026-12-31) — weekly render loop; pair with YouTube **Made with AI** in OpenQuok.  
**Cover (live):** `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.8733308620877305.jpg` (hero — multi-network AI labels; not duplicated in `content`).  
**Inline images:** Optional — add `data-storage-path` screenshots from the Post Editor after publish; body works without images.

---

## title

```
How to label post as AI-made on each channel in OpenQuok
```

## slug

```
how-to-label-post-as-ai-made-on-each-channel-in-openquok
```

## description

```
Turn on AI labels in OpenQuok before you publish to Facebook, Instagram, Threads, X, YouTube, TikTok, or Dev.to. Platforms now limit reach when AI is hidden; each channel uses its own setting in the post editor.
```

## topic

```
Feature Walkthroughs by Use Case (slug: feature-walkthroughs-by-use-case, id: d5f7a000-0000-4000-a000-000000000203)
```

## reading_time_minutes

```
20
```

---

## Audience card — preset

```
team-social-managers
```

## Audience card — title

```
Social leads who schedule AI-assisted video and copy
```

## Audience card — description

```
You publish through OpenQuok and need the right platform flag on every network—not a single generic “AI” checkbox that breaks on the next channel.
```

## Audience card — audience_type (optional)

```
Marketing teams and operators who use OpenQuok composer, public API, or CLI for multi-channel posts
```

---

## product.name

```
OpenQuok Social Scheduler
```

## product.description

```
Approval-first scheduler with AI labels on Facebook, Instagram, Threads, X, YouTube, TikTok, Dev.to, and more. Draft in the dashboard, with agents, or through the public API; publish through official OAuth.
```

## product.brand

```
OpenQuok
```

## product.url

```
https://www.openquok.com/social-media-management
```

---

## howto_name

```
Disclose AI content when you schedule in OpenQuok
```

### howto_step 1 name

```
Know which setting each network uses
```

### howto_step 1 text

```html
<p>Each network uses a different control. <strong>Facebook Page</strong> and <strong>Instagram</strong> use <strong>AI disclosure</strong> (Meta <code>is_ai_generated</code> in API settings). <strong>Threads</strong>, <strong>X</strong>, and <strong>YouTube</strong> use <strong>Made with AI</strong> (<code>made_with_ai</code> or nested keys such as <code>threads.madeWithAi</code>). <strong>TikTok</strong> uses <strong>Made with AI</strong> on video (<code>video_made_with_ai</code>). <strong>Dev.to</strong> uses an <strong>AI disclosure</strong> dropdown (No AI, Some AI, Fully autonomous)—not a single on/off switch. LinkedIn, Bluesky, and Skool have no matching toggle in OpenQuok yet. Start with <a href="/docs/platforms/per-channel-settings">Per-channel settings</a>, then the <a href="/docs/public-api-providers">provider doc</a> for each channel you schedule.</p>
```

### howto_step 2 name

```
Open Settings in the Post Editor
```

### howto_step 2 text

```html
<p>Select the channel chip for the account you publish to. Open <strong>Settings</strong> in the accordion. Turn on <strong>AI disclosure</strong> or <strong>Made with AI</strong> when the asset is AI-generated or AI-edited and the network expects a label. Instagram and Threads apply disclosure at <strong>container create</strong>. Facebook Page applies it on the published post node after the Reel or feed post succeeds. Stories on Facebook Page do not support the Page disclosure toggle.</p>
```

### howto_step 3 name

```
Match carousels, Reels, and follow-ups
```

### howto_step 3 text

```html
<p>On <strong>Instagram</strong> and <strong>Threads</strong> carousels, set disclosure once on the parent container—not on each slide. Scheduled <strong>follow-up comments</strong> on Threads inherit the root disclosure when the main post had it enabled. See <a href="/docs/creating-posts/threads-and-comments">Threads and comments</a> for delay rules. For Reels, attach one MP4 and keep disclosure aligned with photorealistic or realistic synthetic audio rules from Meta.</p>
```

### howto_step 4 name

```
Pass the same flag from API, CLI, or MCP
```

### howto_step 4 text

```html
<p>In JSON settings for a scheduled post, set the flag for each provider before enqueue. Examples: <a href="/docs/public-api-providers/facebook#ai-disclosure">Facebook Page</a>, <a href="/docs/public-api-providers/instagram-business#ai-disclosure">Instagram</a>, <a href="/docs/public-api-providers/threads#ai-disclosure">Threads</a>, <a href="/docs/public-api-providers/x">X</a> (<code>made_with_ai</code> / <code>x.madeWithAi</code>, posts only), <a href="/docs/public-api-providers/youtube#ai-disclosure">YouTube</a>, <a href="/docs/public-api-providers/tiktok">TikTok</a> (<code>video_made_with_ai</code>), and <a href="/docs/public-api-providers/devto">Dev.to</a> (<code>ai_disclosure_level</code>). CLI: <a href="/docs/cli-examples/facebook">Facebook</a>, <a href="/docs/cli-examples/instagram">Instagram</a>, <a href="/docs/cli-examples/threads">Threads</a>, <a href="/docs/cli-examples/x">X</a>, <a href="/docs/cli-examples/youtube">YouTube</a>. Agents should save as <strong>scheduled</strong> or <strong>draft</strong> so a human confirms labels before publish—see <a href="/docs/getting-started-for-mcp">MCP getting started</a>.</p>
```

### howto_step 5 name

```
Approve on the calendar
```

### howto_step 5 text

```html
<p>Disclosure is part of compliance review. Move the row through <a href="/docs/posts-management/kanban">kanban</a> or <a href="/docs/posts-management/calendar">calendar</a> approval before due time. Pair with <a href="/tools/humanizer">Humanizer</a> when voice is robotic but the clip still needs a label. Read <a href="/blog/best-buffer-alternatives-for-teams-that-approve-ai-content-before-posting">teams that approve AI content before posting</a> for the wider approval pattern.</p>
```

### howto_step 6 name

```
Audit open-source publish code if you self-host
```

### howto_step 6 text

```html
<p>OpenQuok is open source. Inspect <code>backend/integrations/providers/</code> for the exact Graph and upload calls your build sends. Self-host operators still use the same OAuth surfaces as Cloud. Start at <a href="/self-hosting">Self-hosting</a> and <a href="/docs/social-integration/facebook">Facebook integration</a>.</p>
```

---

## FAQ

### FAQ 1 question

```
Does OpenQuok use one global AI disclosure toggle for all channels?
```

### FAQ 1 answer

```html
<p>No. Caption text can stay in <a href="/docs/creating-posts/global-vs-per-channel">Global mode</a>, but each connected channel has its own label in <strong>Settings</strong>—not one checkbox for every network. Facebook Page and Instagram use <strong>AI disclosure</strong>. Threads, X, and YouTube use <strong>Made with AI</strong>. TikTok uses <strong>Made with AI</strong> on video. Dev.to uses a four-option <strong>AI disclosure</strong> list. The editor labels for each chip are listed in <a href="/docs/platforms/per-channel-settings">Per-channel settings</a>; API keys live in each <a href="/docs/public-api-providers">provider doc</a>. Turn labels on only where the post qualifies and the control applies to that post type.</p>
```

### FAQ 2 question

```
When should I turn on AI disclosure on Instagram Reels?
```

### FAQ 2 answer

```html
<p>Turn it on when the Reel is AI-generated or AI-edited and you want Meta’s <strong>AI info</strong> label on the published media. Meta may require disclosure for photorealistic AI video or realistic synthetic audio even if you skip the toggle. OpenQuok sets the flag at container create so scheduled Reels stay consistent with feed and Story posts. See <a href="/docs/public-api-providers/instagram-business#ai-disclosure">Instagram Business AI disclosure</a> and Instagram Reels strategy.</p>
```

### FAQ 3 question

```
Do Facebook Stories support AI disclosure in OpenQuok?
```

### FAQ 3 answer

```html
<p>No. Page <strong>Stories</strong> do not support <code>is_ai_generated</code> / <code>facebook.isAiGenerated</code> in OpenQuok. Use disclosure on feed posts and Reels. Plan Story creative separately if labels matter for your campaign.</p>
```

### FAQ 4 question

```
How do Threads follow-up replies inherit AI disclosure?
```

### FAQ 4 answer

```html
<p>When the root Threads post had <strong>Made with AI</strong> enabled, scheduled follow-up parts reuse that disclosure on the same account chain. This keeps multi-part threads honest without re-opening Settings on every reply row. Details: <a href="/docs/public-api-providers/threads#ai-disclosure">Threads provider settings</a>.</p>
```

### FAQ 5 question

```
Does YouTube AI disclosure reduce reach?
```

### FAQ 5 answer

```html
<p>OpenQuok does not promise a reach outcome. Enabling <strong>Made with AI</strong> sets <code>containsSyntheticMedia</code> on upload so YouTube gets the altered-content flag you chose. That is separate from caption quality and from invisible marks some AI voice tools add (for example ElevenLabs SynthID on generated audio). Faceless creators often debate Studio labels, monetization, and SynthID in the same thread—use those talks as orientation, not legal advice. Examples: <a href="https://www.youtube.com/watch?v=HaPqgjIumq4&amp;t=54">ElevenLabs SynthID and faceless channels</a> and <a href="https://www.youtube.com/watch?v=Xp20eOE3H9A&amp;t=10">faceless AI channels and SynthID</a>. API shape: <a href="/docs/public-api-providers/youtube#ai-disclosure">YouTube AI disclosure</a>. Weekly faceless production: <a href="/blog/claude-faceless-youtube-mini-documentary-explainers-animation">Claude faceless YouTube</a>.</p>
```

### FAQ 6 question

```
Can agents set disclosure without human review?
```

### FAQ 6 answer

```html
<p>Agents can pass <code>made_with_ai</code> or <code>is_ai_generated</code> in post settings through the Public API or MCP, but OpenQuok still benefits from human approval on the calendar. Automated publish without review increases policy risk on every network. See <a href="/blog/best-buffer-alternatives-for-teams-that-approve-ai-content-before-posting">approve AI content before posting</a>.</p>
```

### FAQ 7 question

```
Where is TikTok AI disclosure in OpenQuok?
```

### FAQ 7 answer

```html
<p>Open the TikTok chip, open <strong>Settings</strong>, and enable <strong>Made with AI</strong> on video posts when TikTok expects a label. In API JSON use <code>video_made_with_ai</code>. Direct post mode sends the flag at publish; inbox upload still lets you set it for video you finish in the app. See <a href="/docs/platforms/per-channel-settings">Per-channel settings</a> (TikTok) and <a href="/docs/public-api-providers/tiktok">TikTok provider docs</a>.</p>
```

### FAQ 8 question

```
What JSON examples should I give to agent/chat to use for Facebook Page in the public API?
```

### FAQ 8 answer

```html
<p>Use <code>is_ai_generated</code>, <code>isAiGenerated</code>, or nested <code>facebook.isAiGenerated</code> inside post settings. OpenQuok applies Graph API v27+ self-disclosure after a successful feed or Reel publish. Example payloads are in <a href="/docs/public-api-providers/facebook#ai-disclosure">Facebook Page AI disclosure</a>.</p>
```

### FAQ 9 question

```
Does X support Made with AI on long-form Articles?
```

### FAQ 9 answer

```html
<p>No. <strong>Made with AI</strong> applies to standard <strong>Post</strong> mode only. When you pick <strong>Article</strong>, OpenQuok hides disclosure toggles for that chip. Use posts for labeled short updates; handle article transparency in the HTML body when your policy requires it. See <a href="/docs/platforms/per-channel-settings">Per-channel settings</a> (X) and <a href="/docs/public-api-providers/x">X Settings</a>.</p>
```

### FAQ 10 question

```
How does Dev.to AI disclosure work in OpenQuok?
```

### FAQ 10 answer

```html
<p>Dev.to uses Forem’s editor AI label, not Meta’s on/off flags. In Settings pick <strong>Not disclosed</strong>, <strong>No AI</strong>, <strong>Some AI</strong>, or <strong>Fully autonomous</strong>. OpenQuok sends <code>ai_disclosure_level</code> when the level is not <code>not_disclosed</code>. API aliases include <code>ai_disclosure_level</code> and <code>aiDisclosureLevel</code> in the <code>devto</code> settings bucket. See <a href="/docs/public-api-providers/devto">Dev.to Settings</a> and schedule articles from <a href="/docs/social-integration/devto">Dev.to integration</a>.</p>
```

---

## content (HTML source)

```html
<h2>Platforms now label AI and control reach</h2><p>Major social apps no longer treat synthetic media as invisible. Meta shows <strong>AI info</strong> on posts and Reels when you disclose. YouTube and TikTok ask for labels on realistic altered or AI-edited video. Recommendation systems can also limit distribution when viewers feel misled—especially when an account presents an AI-generated person as human without the profile controls Meta documents for persona accounts.</p><p>Instagram’s creator policy separates two jobs. <strong>Profile-level</strong> labels apply when the featured identity on the account is AI-generated. <strong>Post-level</strong> disclosure applies when a specific Reel or feed item is AI-generated or AI-edited photorealistic media. AI captions, graphics, and ordinary edits on a human-led brand usually sit outside the profile penalty—but undisclosed synthetic faces on Reels can still trigger integrity reviews and weaker Explore or Reels distribution. Teams often feel that as a sudden reach drop, not a failed upload.</p><p>YouTube altered-content rules, TikTok video labels, and Meta container flags land on the same operations desk when one scheduler posts everywhere. This guide shows where to set each flag in OpenQuok before approval. For Instagram trial Reels, persona versus founder accounts, and trust, read Instagram Reels strategy: AI disclosure, trial Reels, and trust. For detectors, bans, and robotic copy, read <a href="/blog/platforms-are-adding-ai-labels-detectors-and-bans-your-draft-can-still-sound-like-a-machine">AI labels, detectors, and bans</a>.</p><h2>Which channels have an AI label in OpenQuok</h2><p>OpenQuok shows a label control in <strong>Settings</strong> for <strong>Facebook Page</strong>, <strong>Instagram</strong>, <strong>Threads</strong>, <strong>X</strong> (standard posts only), <strong>YouTube</strong>, <strong>TikTok</strong> (video), and <strong>Dev.to</strong> (four disclosure levels). <strong>LinkedIn</strong>, <strong>Bluesky</strong>, <strong>Skool</strong>, and most other channels do not have a matching toggle yet. When policy requires transparency there, add it on the network itself or in the caption. Instagram profile badges for AI personas are set in the Instagram app—not in OpenQuok.</p><h2>Why each channel needs its own label</h2><p>Teams use OpenQuok to queue the same campaign on a <strong>Facebook Page</strong>, an <strong>Instagram</strong> profile, <strong>Threads</strong>, <strong>YouTube</strong>, and <strong>X</strong> in one afternoon. Each network reads a different field. If you skip the post-level flag, the upload can still succeed while labels and reach suffer. If you send the wrong key in JSON, the job can succeed while the label never appears.</p><p>OpenQuok keeps labels beside Reel type, collaborators, and plugs in the post editor <strong>Settings</strong> panel. You set them per channel before you schedule. The same choices travel through the public API, CLI, and MCP when your automation sends settings on the post row.</p><p>This walkthrough covers <strong>where to click</strong> and <strong>how approval fits</strong>. For Page-level bans and automation hygiene, read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel</a>.</p><h2>Four label styles you will see in Settings</h2><p>You do not need every API name on day one—you need the right style for the channel chip you selected. Integrators can copy keys from the table; operators can rely on the toggle labels in the editor.</p><div class="blog-table-scroll" id="blog-table-1"><table class="blog-content-table"><tbody><tr><th><p>Style</p></th><th><p>Channels</p></th><th><p>In the post editor</p></th><th><p>When the network gets the label</p></th></tr><tr><td><p>Meta Page post</p></td><td><p>Facebook Page feed and Reels</p></td><td><p><strong>AI disclosure</strong></p></td><td><p>After publish on the Page post</p></td></tr><tr><td><p>Meta container</p></td><td><p>Instagram, Threads</p></td><td><p><strong>AI disclosure</strong> or <strong>Made with AI</strong></p></td><td><p>When the media container is created</p></td></tr><tr><td><p>Made with AI toggle</p></td><td><p>X, YouTube, TikTok video</p></td><td><p><strong>Made with AI</strong></p></td><td><p>At publish or upload (network-specific)</p></td></tr><tr><td><p>Dev.to levels</p></td><td><p>Dev.to articles</p></td><td><p><strong>AI disclosure</strong> dropdown</p></td><td><p>When the article is created on Dev.to</p></td></tr></tbody></table></div><p>Threads uses <strong>Made with AI</strong> in the editor and maps to Meta’s container flag. Instagram and Facebook Page both say “AI disclosure” in the UI but apply the label at different times: Instagram at container create; Facebook Page after feed or Reel publish. Stories on Facebook Page do not support the Page toggle.</p><h2>Post editor walkthrough: Facebook Page</h2><p>Connect the Page with Meta OAuth from <a href="/docs/channels/connect">Connect a channel</a>. Open the Post Editor and select your Facebook Page chip. Attach copy and, for a Reel, one MP4. Open <strong>Settings</strong> for that chip.</p><p>Enable <strong>AI disclosure</strong> when the creative is AI-generated or AI-edited and you want Meta’s <strong>AI info</strong> on the published Page post. Leave it off only when you are sure the asset does not require labeling under your policy review.</p><p>Save as draft or schedule. Approve on the <a href="/docs/posts-management/calendar">calendar</a> before due time. OpenQuok publishes through the Graph API and applies disclosure on supported feed and Reel outcomes. Stories on Page do not use this toggle—plan Story campaigns without relying on the same flag.</p><p>Operators who schedule many Reels should also read volume and integrity guidance in <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Facebook Page scheduling with OpenQuok</a>.</p><h2>Post editor walkthrough: Instagram Business and Instagram Standalone</h2><p>Select the Instagram chip. Choose post type: feed, Reel, Story, or carousel. Open <strong>Settings</strong> and enable <strong>AI disclosure</strong> when appropriate.</p><p>For <strong>carousels</strong>, disclosure applies to the parent container only. Do not expect per-slide labels from OpenQuok—Meta models the parent once. For <strong>Reels</strong>, container create happens before <code>media_publish</code>, so a scheduled Reel keeps the label you set at draft time.</p><p>Trial Reel and graduation options remain separate toggles in Settings. Disclosure is about transparency on AI-edited creative, not about whether the Reel is a trial. Strategy for trial tests lives in Instagram Reels strategy.</p><p>API users mirror the composer with <code>is_ai_generated</code> or <code>instagram.isAiGenerated</code> in settings JSON. See <a href="/docs/public-api-providers/instagram-business#ai-disclosure">Instagram Business AI disclosure</a> and <a href="/docs/cli-examples/instagram">Instagram CLI examples</a>.</p><h2>Post editor walkthrough: Threads</h2><p>Threads uses <strong>Made with AI</strong> in Settings. OpenQuok sends <code>is_made_with_ai</code> on the container when you publish the root post or carousel parent.</p><p>If you add <a href="/docs/creating-posts/threads-and-comments">follow-up comments</a> on the same Threads account, replies inherit disclosure when the root post had Made with AI enabled. That reduces mistakes on thread chains you built in one composer session.</p><p>Use flat <code>made_with_ai</code> or nested <code>threads.madeWithAi</code> in API payloads—the resolver accepts both. Full field table: <a href="/docs/public-api-providers/threads#ai-disclosure">Threads AI disclosure</a>.</p><h2>Post editor walkthrough: YouTube</h2><p>Attach the video file and select the YouTube channel. Open <strong>Settings</strong> and enable <strong>Made with AI</strong> when the upload is realistic altered or synthetic footage under YouTube’s altered-content rules.</p><p>OpenQuok sets <code>status.containsSyntheticMedia</code> on the insert path when disclosure is on. This is independent of title, description, and thumbnails—set those fields as usual.</p><p>Long-form automation workflows should still pass human review on the calendar. See <a href="/docs/public-api-providers/youtube#ai-disclosure">YouTube provider AI disclosure</a> and <a href="/docs/cli-examples/youtube">YouTube CLI examples</a>.</p><p>Faceless channels sometimes mix three ideas: whether <strong>Made with AI</strong> hurts reach, whether YouTube policy targets automation, and whether SynthID on AI voice changes outcomes. OpenQuok only sends the upload boolean you enable—it does not add SynthID or other vendor watermarks. Creator walkthroughs: <a href="https://www.youtube.com/watch?v=HaPqgjIumq4&amp;t=54">SynthID and faceless channels</a>, <a href="https://www.youtube.com/watch?v=Xp20eOE3H9A&amp;t=10">faceless AI channels and SynthID</a>. For script-to-schedule workflow, see <a href="/blog/claude-faceless-youtube-mini-documentary-explainers-animation">Claude faceless YouTube</a>.</p><h2>Post editor walkthrough: X</h2><p>Select your X chip and keep <strong>Post</strong> as the post type for standard tweets. Open <strong>Settings</strong> and turn on <strong>Made with AI</strong> when the tweet should carry X’s AI-generated label.</p><p><strong>Article</strong> mode (long-form HTML on X Premium) hides Made with AI and other post-only toggles. Plan labeled short posts separately from articles, or state transparency in the article body when your policy requires it.</p><p>In API JSON use <code>made_with_ai</code> or <code>x.madeWithAi</code> inside the X settings bucket. See <a href="/docs/platforms/per-channel-settings">Per-channel settings</a> (X) and <a href="/docs/public-api-providers/x">X Settings</a>. CLI examples: <a href="/docs/cli-examples/x">X CLI</a>.</p><h2>Post editor walkthrough: TikTok</h2><p>Select TikTok, attach video, and choose <strong>Direct post</strong> or <strong>Inbox upload</strong> in Settings. Enable <strong>Made with AI</strong> on video when TikTok expects a label on that clip.</p><p>Direct post sends the flag when OpenQuok publishes to the profile. Inbox upload still stores your choice for video you finish in the TikTok app within the inbox window. Photo carousels follow TikTok’s photo rules; video disclosure is the common case for AI-edited shorts.</p><p>API users set <code>video_made_with_ai</code> in TikTok settings. See <a href="/docs/public-api-providers/tiktok">TikTok provider docs</a> and warm-up guidance in <a href="/blog/how-to-warm-up-a-tiktok-account-to-reach-a-us-audience">how to warm up a TikTok account</a> when you scale labeled clips.</p><h2>Post editor walkthrough: Dev.to</h2><p>Dev.to is markdown articles, not social video. Select the Dev.to chip, set title and tags, and open <strong>Settings</strong>. Use the <strong>AI disclosure</strong> dropdown: <strong>Not disclosed</strong>, <strong>No AI</strong>, <strong>Some AI</strong>, or <strong>Fully autonomous</strong>.</p><p>This matches Forem’s editor AI label—not Meta’s single on/off flag. OpenQuok sends <code>ai_disclosure_level</code> when you pick a level other than Not disclosed. Pair with <strong>Article status</strong> when you schedule a Dev.to draft versus a live article.</p><p>API aliases include <code>ai_disclosure_level</code> and <code>aiDisclosureLevel</code> under the <code>devto</code> bucket. See <a href="/docs/public-api-providers/devto">Dev.to Settings</a> and <a href="/docs/social-integration/devto">Dev.to integration</a>. For republishing long X articles to Dev.to, read <a href="/blog/how-to-write-viral-x-articles-repurpose-automation-with-grok-bot">viral X Articles repurpose automation</a>.</p><h2>Channels without a label toggle in OpenQuok</h2><p><strong>LinkedIn</strong>, <strong>LinkedIn Page</strong>, <strong>Bluesky</strong>, <strong>Skool</strong>, and <strong>Reddit</strong> (manual posting) do not expose an AI label in OpenQuok Settings today. Your team can still disclose in the caption, in the native app after publish, or in campaign copy when lawyers require it.</p><p>Do not copy Instagram or X JSON keys into LinkedIn settings buckets—they will not map to a label. When OpenQuok adds a provider toggle, the row will appear in <a href="/docs/platforms/per-channel-settings">Per-channel settings</a> and the matching <a href="/docs/public-api-providers">provider doc</a>.</p><h2>Automation: one post, settings per channel</h2><p>Scheduled posts store per-provider settings on the row. Your agent or script sets the boolean inside the bucket for each integration id you publish to.</p><p>A minimal multi-channel pattern: one row with <code>settings.facebook.isAiGenerated</code>, <code>settings.instagram.isAiGenerated</code>, <code>settings.threads.madeWithAi</code>, <code>settings.youtube.madeWithAi</code>, <code>settings.x.madeWithAi</code> (posts only), <code>video_made_with_ai</code> for TikTok, and <code>ai_disclosure_level</code> for Dev.to—each only on chips that actually publish. Flat aliases such as <code>made_with_ai</code> or <code>is_ai_generated</code> still resolve when the provider doc allows them.</p><p>Do not auto-publish from MCP without a human gate when disclosure is legally sensitive. Land rows as <code>draft</code> or <code>scheduled</code> and use workspace approval. The pattern matches <a href="/blog/best-buffer-alternatives-for-teams-that-approve-ai-content-before-posting">teams that approve AI content before posting</a> and <a href="/blog/openquok-vs-postiz-two-open-source-schedulers-different-strengths">scheduler architecture choices</a> when you self-host.</p><h2>Labels are not voice polish</h2><p>Labels tell viewers the asset used AI tools. They do not replace a human-sounding caption. Run stiff agent drafts through <a href="/tools/humanizer">Humanizer</a> before you schedule. Read <a href="/blog/how-openquok-humanizer-rewrites-a-draft-in-the-browser">How OpenQuok Humanizer rewrites a draft in the browser</a> and <a href="/blog/platforms-are-adding-ai-labels-detectors-and-bans-your-draft-can-still-sound-like-a-machine">AI labels, detectors, and bans</a> when both problems appear on the same campaign.</p><p>Approval-first scheduling keeps disclosure and copy review on one kanban. Connect channels once at <a href="/channels/connect">Channels</a>, then treat Settings on each row as part of compliance—not as an afterthought on publish day.</p><h2>Checklist before you click Schedule</h2><ul><li><p>Did you select the correct channel chip for each account that will publish?</p></li><li><p>Does each chip use the right label style (AI disclosure vs Made with AI vs Dev.to levels)?</p></li><li><p>For X, is the post type <strong>Post</strong> when you need Made with AI?</p></li><li><p>For carousels, did you set the label once on the parent?</p></li><li><p>For Threads chains, did the root post set Made with AI when follow-ups need the same signal?</p></li><li><p>For TikTok video, is Made with AI set when policy requires it?</p></li><li><p>For Dev.to, did you pick an AI disclosure level—not leave Not disclosed by habit?</p></li><li><p>Did a teammate approve the row on calendar or kanban?</p></li><li><p>For self-host, did you verify provider code version matches the docs you read?</p></li></ul><p>Next step for Instagram-heavy teams: Instagram Reels strategy. Next step for Meta Page operators: <a href="/docs/social-integration/facebook">Facebook Page integration</a> and <a href="/channels/instagram">Instagram channel</a> landing pages.</p><h2>Global vs per-channel when only some posts need a label</h2><p>Many rows use <a href="/docs/creating-posts/global-vs-per-channel">Global mode</a> for caption text but still need different Settings per chip. Example: you schedule one talking-head clip to LinkedIn without synthetic media, the same file to YouTube with <strong>Made with AI</strong> on, and a text-only post to X without disclosure.</p><p>Unlock per-channel edits when one network in the group needs a label. Re-lock global caption work when copy is shared. Do not copy Instagram disclosure keys into LinkedIn settings—LinkedIn rows in OpenQuok use their own provider bucket.</p><h2>Agent and skill recipes</h2><p>If you assemble skills in <a href="/tools/skill-builder">Skill Builder</a>, add a rule to every schedule recipe: set provider AI flags when the asset is synthetic. Point operators to <a href="/docs/agent-setup-guides">Agent setup guides</a> and the public API field tables—<a href="/docs/public-api-providers/instagram-standalone">Instagram Standalone Settings</a> uses the same <code>providerSettingsByIntegrationId</code> shape as Business. AI disclosure keys and a full Reel payload live in <a href="/docs/public-api-providers/instagram-business#ai-disclosure">Instagram Business AI disclosure</a>.</p><p>Prompt after connect:</p><blockquote><p>List my integrations. Draft one <strong>scheduled</strong> Instagram Reel for tomorrow with AI disclosure on. Put <code>is_ai_generated: true</code> (or <code>instagram.isAiGenerated: true</code>) inside <code>providerSettingsByIntegrationId</code> for my Instagram integration id. Attach one MP4 in <code>media</code> after upload.</p></blockquote><p>Give agents this JSON skeleton in the skill footer so they do not copy Facebook or YouTube keys onto Instagram:</p><pre><code>{
  "body": "Weekly reel — visuals made with AI",
  "scheduledAt": "2026-05-16T10:00:00.000Z",
  "status": "scheduled",
  "integrationIds": ["&lt;instagram-integration-id&gt;"],
  "isGlobal": true,
  "media": [{ "id": "reel-1", "path": "FILE_PATH_FROM_UPLOAD" }],
  "providerSettingsByIntegrationId": {
    "&lt;instagram-integration-id&gt;": {
      "is_ai_generated": true
    }
  }
}</code></pre><p>Nested form is equivalent: <code>"instagram": { "isAiGenerated": true }</code> under the same UUID. Replace placeholders with your integration id and upload path. Review the draft JSON in the dashboard, then approve on the calendar before publish.</p><h2>What OpenQuok does not do</h2><p>OpenQuok does not decide legal outcomes for you. It sends the boolean you enable to the network APIs documented in provider pages. It does not bypass Meta integrity reviews, TikTok moderation, or YouTube altered-content appeals. It does not post through password-automated browsers. Use OAuth connects and official publish paths so reviewers see a clean pattern when they audit your account.</p><h2>Regression tests your team can run each quarter</h2><p>Pick one draft post per network family. Schedule five minutes in the future on a test account. Confirm the published post shows the expected label in the native app. Log screenshots in your compliance folder. When Meta or YouTube changes API wording, update your internal checklist and re-run the test. OpenQuok documents field names in <a href="/docs/public-api-providers">provider pages</a>—subscribe to your self-host upgrade notes when you pin a release.</p><p>If a publish succeeds but the label is missing, open the row history in the dashboard and verify Settings were saved on the version that published. Most mismatches are unset booleans on multi-channel rows, not scheduler bugs.</p><p>Train new teammates with one live walkthrough: connect a sandbox channel, schedule a single Reel or short with disclosure on, approve, and verify the label in the native app. That fifteen-minute ritual prevents months of silent misconfiguration.</p>
```

---

## Post-paste checklist

- [ ] Topic = Feature Walkthroughs by Use Case (`d5f7a000-0000-4000-a000-000000000203`)
- [ ] FAQ / HowTo / Product / Audience card only in form fields
- [ ] Hero = live cover path above (re-upload only if art changes)
- [ ] After intro rewrite: paste updated `content` HTML in blog-manager
- [ ] Optional: add Post Editor screenshots with `data-storage-path` in `content`