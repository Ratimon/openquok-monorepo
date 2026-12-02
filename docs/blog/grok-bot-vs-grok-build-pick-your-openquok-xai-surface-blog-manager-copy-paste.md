# Grok Bot vs Grok Build — secret-admin copy & paste (Grok Build 2.0 refresh)

**Workflow:** secret-admin → **blog-manager** → edit existing post **or** paste into **Content → HTML source**.  
**Live:** [grok-bot-vs-grok-build-pick-your-openquok-xai-surface](https://www.openquok.com/blog/grok-bot-vs-grok-build-pick-your-openquok-xai-surface)  
**Topic:** [How-to Tutorials](https://www.openquok.com/blog/topic/howtotutorials) (`d5f7a000-0000-4000-a000-000000000202`)  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only** — do not duplicate in `content` HTML ([web-seo-blog](../.cursor/rules/web-seo-blog.mdc)).

**Cover:** `https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.8801018709391152.jpg` (`data-storage-path`: `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.8801018709391152.jpg`).

**Inline images (keep all three in `content`):**

| # | `data-storage-path` | `alt` | Placement |
|---|---------------------|-------|-----------|
| 1 | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.1395973104853665.png` | X AI 's audiences | After the intro paragraph that names Grok Bot vs Grok Build |
| 2 | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.8485235199119804.png` | Login with Grok bot + OpenQuok | After the first paragraph under **Grok Bot at a glance** |
| 3 | `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.6248772751700832.png` | Setup OpenQuok with Grok Build | After the first paragraph under **Grok Build at a glance** (terminal TUI) |

**Note (2026-12-02):** Live `content` has **three** inline images again (`139597…`, `848523…`, `624877…`). Keep them when you paste this pack. Re-paste **FAQ #4–#7** from this file if production still shows outdated Cursor / Claude Cowork wording in the accordion.

---

## FAQ: production URL vs this pack

**Production** has **six** FAQ rows (plain text in JSON-LD). **This pack** has **seven** (`faq — question N` / `faq — answer N` with HTML `<p>` + internal links). Paste each answer into blog-manager **FAQ → HTML source**.

| # | [Production](https://www.openquok.com/blog/grok-bot-vs-grok-build-pick-your-openquok-xai-surface) | This pack |
|---|-------------|-----------|
| 1–2 | Scheduler + Bot vs Build (prod #2 has setup links) | Same topics; pack answers include `<a href="…">` links |
| 3 | Grok web chatbot vs Grok Build | Same (pack **#3**) |
| 4 | Cursor — outdated “OpenQuok inside Agent and Composer” | Pack **#4** — MCP wording + `/agents/cursor` |
| — | *(not on production)* | Pack **#5** — **Did Cursor become Grok Build?** |
| 5–6 | Autopublish (long) + one workspace | Pack **#6–7** (autopublish expanded + workspace with `/agents` link) |

**Remaining prod gap:** production FAQ #4 still needs the pack **#4** answer on publish. Add pack **#5** on live if you want the rebrand FAQ visible in the accordion.

---

## title

```
Grok Bot vs Grok Build: Pick Your OpenQuok xAI Surface
```

## slug

```
grok-bot-vs-grok-build-pick-your-openquok-xai-surface
```

## description

```
Grok Bot vs Grok Build for OpenQuok: always-on teammate vs Grok Build coding (desktop app + terminal TUI). Same workspace—pick where you type.
```

## topic_id

```
d5f7a000-0000-4000-a000-000000000202
```

## reading_time_minutes

```
12
```

---

## Audience card — preset

```
developer
```

## Audience card — title

```
Developers picking an xAI surface for OpenQuok
```

## Audience card — description

```
You use Grok Bot, Grok Build, or Cursor and want one OpenQuok workspace. This post maps cloud teammate vs unified terminal CLI vs editor MCP—without mixing in unrelated harness families.
```

## Audience card — audience_type (optional)

```
Developers and founders on xAI tooling with OpenQuok
```

---

## product.name

```
OpenQuok
```

## product.description

```
Social scheduler for AI agents. Draft from Grok Bot, Grok Build, or Cursor. You review and approve on the calendar or kanban.
```

---

## howto_name

```
Pick a Grok Bot or Grok Build surface for OpenQuok
```

### howto_step 1 name

```
List where you type
```

### howto_step 1 text

```
<p>Write two lines: the app you use all day (<a href="/agents/grok-bot">Grok Bot</a> chat vs <a href="/agents/grok-build">Grok Build</a> terminal vs <a href="/agents/cursor">Grok Build desktop</a> in Agent and Composer), and how many named agents you need this quarter.</p>
```

### howto_step 2 name

```
Map that to a surface
```

### howto_step 2 text

```
<p>Shortlist <a href="/agents/grok-bot">Grok Bot</a> for many cloud Bots. Shortlist <a href="/agents/grok-build">Grok Build</a> for the unified terminal CLI. Shortlist <a href="/agents/cursor">Cursor + OpenQuok</a> if Agent and Composer in the repo is home. Compare always-on hosts in <a href="/blog/pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse">Pick Your Always-On Agent</a>.</p>
```

### howto_step 3 name

```
Wire OpenQuok once
```

### howto_step 3 text

```
<p><a href="/sign-up">Sign up</a>. Connect channels. Install <code>openquok-core</code> per <a href="/docs/agent-setup-guides/grok-bot">Grok Bot setup</a>, or add HTTP MCP from <a href="/docs/mcp-setup-guides/grok-build">Grok Build setup</a> or <a href="/docs/mcp-setup-guides/cursor">Cursor MCP setup</a>. Create an <code>opo_…</code> token under Developers → Access.</p>
```

### howto_step 4 name

```
Run one real job
```

### howto_step 4 text

```
<p>Ask for one draft with a real integration UUID from <code>openquok integrations:list</code>. Approve it on the <a href="/docs/posts-management/kanban">kanban</a> or calendar. Only then add a second Bot or a second CLI habit. Tool reference: <a href="/docs/mcp-references/tools">MCP tools</a>.</p>
```

---

## faq — question 1

```
Is Grok Bot vs Grok Build a scheduler choice or a Grok surface choice?
```

## faq — answer 1

```
<p><a href="/">OpenQuok</a> is the scheduler. Grok Bot vs Grok Build is the xAI surface: cloud teammate vs terminal MCP client. Both can draft and queue posts. You approve on the calendar or kanban.</p><p>See <a href="/agents/grok-bot">Grok Bot + OpenQuok</a> and <a href="/agents/grok-build">Grok Build + OpenQuok</a>.</p>
```

## faq — question 2

```
Should I use Grok Bot or Grok Build with OpenQuok?
```

## faq — answer 2

```
<p>Use <a href="/agents/grok-bot">Grok Bot</a> when you want many named Bots on one cloud computer and you message from desktop or iOS. Use <a href="/agents/grok-build">Grok Build</a> when you live in the <code>grok</code> CLI and want MCP next to code.</p><p>Setup: <a href="/docs/agent-setup-guides/grok-bot">Grok Bot guide</a> and <a href="/docs/mcp-setup-guides/grok-build">Grok Build MCP setup</a>.</p><p>If you are leaving Grok Bot because of usage or cost, Grok Build is still a terminal MCP client—not a teammate host. See <a href="/blog/best-grok-bot-alternatives-in-2026-for-openquok-social-scheduling">Best Grok Bot Alternatives in 2026</a> for Rakazo, OpenClaw, Dots, and Claude Duet.</p>
```

## faq — question 3

```
How is Grok Build different from the Grok web chatbot?
```

## faq — answer 3

```
<p>Grok Build is xAI’s coding agent CLI. It is not Grok web chat and not <a href="/agents/grok-bot">Grok Bot</a>. A Grok web custom connector does not configure this CLI. Add OpenQuok with <code>grok mcp add --transport http</code>.</p><p>See <a href="/docs/mcp-setup-guides/grok-build">Grok Build MCP setup</a>.</p>
```

## faq — question 4

```
Where does the Grok Build desktop app fit vs Grok Bot and the Grok Build TUI?
```

## faq — answer 4

```
<p>In late 2026, xAI unifies Cursor coding products under <strong>Grok Build</strong>. That is a brand change—not a fourth scheduler surface next to Bot and Build.</p><p><a href="/agents/grok-bot">Grok Bot</a> stays the always-on teammate app. <strong>Grok Build</strong> is the coding brand in two shapes: the <a href="/agents/grok-build">terminal TUI</a> (<code>grok mcp add</code>) and the <a href="/agents/cursor">desktop app</a> you installed as Cursor (MCP in Agent and Composer via <code>.cursor/mcp.json</code>). OpenQuok keeps two setup landings because the config files differ. Same workspace and approval flow.</p><p>Pick the desktop path when the repo is home. Setup: <a href="/docs/mcp-setup-guides/cursor">Grok Build desktop MCP guide</a>. For the unify timeline, see FAQ “Did Cursor become Grok Build?” below.</p>
```

## faq — question 5

```
Did Cursor become Grok Build?
```

## faq — answer 5

```
<p>Yes for coding products. In late 2026, xAI unifies the Cursor desktop app and terminal under <strong>Grok Build</strong>. <code>.cursor/mcp.json</code> and Agent and Composer still work. Run <code>cursor-agent update --channel grok</code> to migrate CLI sessions and keep MCP servers such as OpenQuok.</p><p>Announcement: <a href="https://grok.com/news/cursor-is-now-grok-build" rel="noopener noreferrer nofollow" target="_blank">Cursor is now Grok Build</a>.</p>
```

## faq — question 6

```
Do Grok Bot and Grok Build autopublish to social networks?
```

## faq — answer 6

```
<p>No—not by default in OpenQuok. Agents can <strong>publish now</strong>, <strong>schedule</strong>, or save <strong>drafts</strong>. You control the gate. Review on the calendar or kanban when you want approval. Say “publish now” only when you do not want a review step.</p><p>Neither surface bypasses OpenQuok. See <a href="/pricing">pricing</a> and <a href="/channels">supported channels</a>.</p>
```

## faq — question 7

```
Can one OpenQuok workspace use Grok Bot and Grok Build?
```

## faq — answer 7

```
<p>Yes. Use <a href="/agents/grok-bot">Grok Bot</a> for always-on routines. Use <a href="/agents/grok-build">Grok Build</a> for terminal drafts. Isolate tokens per surface. Do not paste workspace tokens into public chat. Browse all integrations on the <a href="/agents">agents hub</a>.</p>
```

---

## content (HTML source)

```html
<p>You want to use SpaceXSI's subscription in your workflow but still confused what to use. For example, you want to run social media on auto-pilot with Social scheduler like OpenQuok. The real question is: xAI ships more than one product. Which surface should you choose?</p>
<p>xAI gives you different surfaces. <a href="/agents/grok-bot">Grok Bot</a> is an always-on teammate on a shared cloud computer. You message it from desktop or iOS. <a href="/agents/grok-build">Grok Build</a> is the unified terminal agent CLI. You add OpenQuok with MCP. Both can draft and queue posts.</p>
<img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.1395973104853665.png" alt="X AI 's audiences" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.1395973104853665.png">
<p>This post helps you pick a surface. It does not pick a single winner. Many teams run both on one workspace. Start from the <a href="/agents">agent integrations hub</a>.</p>
<p>Grok Bot vs Grok Build is not the same fork as self-host vs cloud. For that, read <a href="/blog/grok-bot-vs-openclaw-pick-your-openquok-social-scheduler-agent">Grok Bot vs OpenClaw</a>. If Grok Bot usage or serving cost pushed you off the teammate app, Grok Build is not the replacement. Start with <a href="/blog/best-grok-bot-alternatives-in-2026-for-openquok-social-scheduling">Best Grok Bot Alternatives in 2026</a> for Rakazo, OpenClaw, Dots, and Claude Duet. For Claude vs ChatGPT harnesses, read <a href="/blog/claude-vs-openai-pick-your-openquok-harness">Claude vs OpenAI</a>.</p>
<p>Grok Bot is one of five always-on hosts. If the choice is Grok Bot versus Claude Duet, Dots, Gemini Task, or Meta Muse, read <a href="/blog/pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse">Pick Your Always-On Agent</a>. If the lab is Google and YouTube, follow <a href="/blog/how-to-post-to-social-media-with-gemini-task-argon-openquok">How to Post to Social Media with Gemini Task + Argon + OpenQuok</a>. Stay here when you already know the stack is xAI and you only need Bot versus Build—and where Cursor fits.</p>
<p>Grok Build is not the Grok web chatbot. A Grok web custom connector does not set up this CLI. See <a href="/docs/mcp-setup-guides/grok-build">Grok Build MCP setup</a>.</p>
<h2>What changed: Cursor is now Grok Build (late 2026)</h2>
<p>In late 2026, xAI unifies Cursor coding products under <strong>Grok Build</strong>. The <strong>desktop app</strong> (what you installed as Cursor) and the <strong>terminal TUI</strong> are both Grok Build. The IDE, agent sessions, and third-party models work as before. OpenQuok still has two setup paths because the config files differ.</p>
<ul>
  <li>
    <p>
      <strong>Desktop app</strong>: <code>.cursor/mcp.json</code> — <a href="/agents/cursor">Cursor + OpenQuok</a> landing (Grok Build desktop).</p>
    </li>
    <li>
      <p>
        <strong>Terminal TUI</strong>: <code>grok mcp add</code> — <a href="/agents/grok-build">Grok Build + OpenQuok</a> landing.</p>
      </li>
      <li>
        <p>From the legacy Grok CLI: <code>grok update --channel unified</code>.</p>
      </li>
      <li>
        <p>From the Cursor CLI: <code>cursor-agent update --channel grok</code>.</p>
      </li>
    </ul>
    <p>Announcement: <a href="https://grok.com/news/cursor-is-now-grok-build" rel="noopener noreferrer nofollow" target="_blank">Cursor is now Grok Build</a>. Changelog: <a href="https://grok.com/product/build/changelog" rel="noopener noreferrer nofollow" target="_blank">Grok Build changelog</a>.</p>
    <h2>OpenQuok stays the same. The Grok surface changes.</h2>
    <p>Every path uses one workspace. Social logins stay in OpenQuok. The assistant lists channels, checks platform limits, and saves drafts. You approve on the calendar or kanban. Nothing publishes on its own.</p>
    <p>For the full second-brain stack with four paste prompts, Notion or Obsidian, Virlo, and OpenQuok drafts, see <a href="/blog/grokbot-second-brain-full-guide-openquok-full-prompts">Grokbot Second Brain Full Guide</a>.</p>
    <p>Grok Bot installs <code>openquok-core</code> on the Bot cloud computer. Grok Build (TUI or desktop app) calls OpenQuok over HTTP MCP. The daily choice is: Grok Bot chat, Grok Build terminal, or Grok Build desktop? xAI plans bill the harness. OpenQuok billing stays on <a href="/pricing">pricing</a>.</p>
    <h2>Grok Bot at a glance</h2>
    <p>Grok Bot is a desktop or iOS teammate. Each Bot gets persistence on a shared cloud environment: browser, filesystem, and shell. You add skills through Plugins or <code>/</code> in chat.</p>
    <img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.8485235199119804.png" alt="Login with Grok bot + OpenQuok" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.8485235199119804.png">
    <p>That shape fits repeatable work. You can run several named Bots with different instructions. You do not provision a server for each Bot.</p>
    <p>For social scheduling, Grok Bot runs <code>openquok-core</code> on that cloud computer. You chat “draft three LinkedIn posts from this doc.” Then you review in OpenQuok.</p>
    <p>Start here: <a href="/agents/grok-bot">Grok Bot + OpenQuok</a>, <a href="/docs/agent-setup-guides/grok-bot">Grok Bot setup</a>, <a href="/blog/schedule-social-posts-from-grok-bot-with-openquok">schedule social posts from Grok Bot</a>, and the <a href="/blog/grokbot-second-brain-full-guide-openquok-full-prompts">Grokbot Second Brain guide</a>.</p>
    <p>For model notes in Cursor or Grok Bot, see <a href="/blog/how-to-post-to-social-media-with-grok-4-7">How to Post to Social Media with Grok 4.7</a>. To place Grok Bot next to the other always-on hosts, see <a href="/blog/pick-your-always-on-agent-claude-duet-dots-grok-bot-gemini-task-or-meta-muse">Pick Your Always-On Agent</a>.</p>
    <h2>Grok Build at a glance</h2>
    <p>Grok Build is xAI’s unified coding brand. This section is the <strong>terminal TUI</strong>. It runs with plugins, skills, and MCP. You add OpenQuok with <code>grok mcp add --transport http</code>. You keep the token in <code>~/.grok/config.toml</code> or in the MCP URL.</p>
    <img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.6248772751700832.png" alt="Setup OpenQuok with Grok Build" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.6248772751700832.png">
    <p>That shape fits code-first work. You draft and schedule beside the repo. You do not need a cloud Bot computer for this path.</p>
    <p>Start here: <a href="/agents/grok-build">Grok Build + OpenQuok</a> and <a href="/docs/mcp-setup-guides/grok-build">Grok Build MCP setup</a>. Create an <code>opo_…</code> token under Developers → Access. In a fresh <code>grok</code> session, ask:</p>
    <blockquote>
      <p>List my connected social media accounts</p>
    </blockquote>
    <p>This split matches Meta’s two surfaces. Meta Muse is a chat host. Muse Code is a terminal MCP client. See <a href="/blog/schedule-social-posts-from-meta-muse">Schedule Social Posts from Meta Muse</a> and <a href="/docs/mcp-setup-guides/muse-code">Muse Code MCP setup</a>. Google’s split is Gemini Task versus Android Studio and Antigravity CLI.</p>
    <h2>What about the Grok Build desktop app and Grok web?</h2>
    <p>The <a href="/agents/cursor">Cursor</a> landing is OpenQuok for the <strong>Grok Build desktop app</strong>. xAI unified the brand; you still use Agent and Composer and <code>.cursor/mcp.json</code>. Setup: <a href="/docs/mcp-setup-guides/cursor">Cursor MCP guide</a>. That is not Grok Bot and not the terminal TUI.</p>
    <p>The <a href="/agents/grok-build">Grok Build</a> landing is the <strong>terminal TUI</strong>. If you used <code>cursor-agent</code> in the shell, migrate with <code>cursor-agent update --channel grok</code>. OpenQuok MCP stays valid.</p>
    <p>Grok web chat is a fourth surface. A custom connector on grok.com does not configure the Grok Build CLI. Use Grok Build when you want the terminal. Use Grok Bot when you want the teammate app.</p>
    <p>OpenAI Dots are not an xAI surface. If you live in ChatGPT, Slack, or Teams, read <a href="/blog/schedule-social-posts-from-openai-dots">Schedule Social Posts from OpenAI Dots</a>. For an open-source Grok-style teammate you host, see Rakazo in <a href="/blog/best-grok-bot-alternatives-in-2026-for-openquok-social-scheduling">Best Grok Bot Alternatives in 2026</a>.</p>
    <h2>Grok Bot vs Grok Build vs Cursor at a glance</h2>
    <table class="blog-content-table" style="min-width: 100px;">
      <colgroup>
        <col style="min-width: 25px;">
          <col style="min-width: 25px;">
            <col style="min-width: 25px;">
              <col style="min-width: 25px;">
              </colgroup>
              <tbody>
                <tr>
                  <th colspan="1" rowspan="1">
                    <p>Dimension</p>
                  </th>
                  <th colspan="1" rowspan="1">
                    <p>Grok Bot</p>
                  </th>
                  <th colspan="1" rowspan="1">
                    <p>Grok Build</p>
                  </th>
                  <th colspan="1" rowspan="1">
                    <p>Cursor</p>
                  </th>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>What it is</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Always-on xAI teammate</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Grok Build terminal TUI</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Grok Build desktop app (Cursor install path)</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>Where you type</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Desktop and iOS app</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Your terminal</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>The repo</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>How OpenQuok connects</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>
                      <code>openquok-core</code> skill on the cloud computer</p>
                    </td>
                    <td colspan="1" rowspan="1">
                      <p>HTTP MCP (<code>grok mcp add</code>)</p>
                    </td>
                    <td colspan="1" rowspan="1">
                      <p>HTTP MCP in <code>.cursor/mcp.json</code>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>Brand (late 2026)</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Grok Bot</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Grok Build</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Grok Build (desktop)</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>How many agents</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Many named Bots on one login</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>One CLI session at a time</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Editor sessions in the project</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>First-class channel on OpenQuok</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>X</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>X</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Same workspace; xAI ecosystem grid</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>Ops load</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>Vendor cloud computer; you manage Bot prompts</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>You keep the CLI and MCP config on the machine</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>You keep Cursor and MCP config in the project</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="1" rowspan="1">
                    <p>OpenQuok start</p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>
                      <a href="/agents/grok-bot">Grok Bot + OpenQuok</a>
                    </p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>
                      <a href="/agents/grok-build">Grok Build + OpenQuok</a>
                    </p>
                  </td>
                  <td colspan="1" rowspan="1">
                    <p>
                      <a href="/agents/cursor">Cursor + OpenQuok</a>
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
            <h2>Scenario: you want several specialized agents on one login</h2>
            <p>Choose Grok Bot. If you need that shape without an xAI cloud desktop, choose Rakazo instead — see <a href="/blog/best-grok-bot-alternatives-in-2026-for-openquok-social-scheduling">Best Grok Bot Alternatives in 2026</a>.</p>
            <p>Create one Bot for drafts from a doc. Create another Bot for weekly analytics. Both call the same OpenQuok workspace. You manage prompts and pause a routine when it is wrong.</p>
            <p>Grok Build is one CLI. It does not give you a marketplace of named Bots on a shared cloud desktop.</p>
            <h2>Scenario: you live in the terminal next to code</h2>
            <p>Choose the Grok Build TUI. Choose the Cursor landing if the Grok Build desktop app is home, not the shell.</p>
            <p>Grok Build fits when you already run <code>grok</code> for code—or when you migrate from <code>cursor-agent</code> with <code>cursor-agent update --channel grok</code>. You add OpenQuok MCP. You ask for drafts without leaving the shell. Follow <a href="/docs/mcp-setup-guides/grok-build">Grok Build MCP setup</a>.</p>
            <p>Grok Bot fits when the work is chat and routines, not a local repo.</p>
            <h2>Scenario: X is your home network</h2>
            <p>Either Grok Bot or Grok Build.</p>
            <p>X is first-class for both on OpenQuok. Connect Facebook, LinkedIn, and the rest in the same workspace when you need them. Channel pages: <a href="/agents/grok-bot/x">Grok Bot on X</a> and <a href="/agents/grok-build/x">Grok Build on X</a>.</p>
            <p>Polish copy in the <a href="/tools/humanizer">Humanizer</a>. Fix crop in the <a href="/tools/photo-editor">Photo Editor</a>. Then approve on OpenQuok.</p>
            <h2>Scenario: you want the fastest path without a local CLI</h2>
            <p>Choose Grok Bot.</p>
            <p>You create the Bot. You install <code>openquok-core</code>. You authenticate once on the cloud computer. You do not maintain <code>~/.grok/config.toml</code>.</p>
            <p>Grok Build is fast if the CLI is already installed. First-time operators still need a token and an MCP entry. Assemble or extend a skill zip in <a href="/tools/skill-builder">Skill Builder</a> when Grok Bot needs channel recipes.</p>
            <h2>Scenario: you must keep the skill off a vendor cloud computer</h2>
            <p>Choose Grok Build on your machine for the xAI terminal path. Choose OpenClaw when you also need Telegram, WhatsApp, or Slack on a Gateway you host. Choose Rakazo when you want Grok-like sandboxed teammates you operate yourself.</p>
            <p>Grok Bot stores skill runtime on xAI’s shared computer. Grok Build stores MCP config on the machine that runs <code>grok</code>. Details: <a href="/blog/grok-bot-vs-openclaw-pick-your-openquok-social-scheduler-agent">Grok Bot vs OpenClaw</a> and <a href="/agents/openclaw">OpenClaw + OpenQuok</a>.</p>
            <h2>Scenario: social scheduling with you in control (all surfaces)</h2>
            <p>Any surface works. Pick from the sections above.</p>
            <p>Shared rules with OpenQuok:</p>
            <ul>
              <li>
                <p>Connect channels in your workspace. Agents target integrations by UUID.</p>
              </li>
              <li>
                <p>Tell the agent to draft or schedule when you want a review step. Say publish now only when you already approved the copy.</p>
              </li>
              <li>
                <p>Use supported channels on the <a href="/channels">channels hub</a>.</p>
              </li>
            </ul>
            <p>MCP tokens: <a href="/docs/getting-started-for-mcp">MCP getting started</a>. Tool names: <a href="/docs/mcp-references/tools">MCP tools reference</a>. Plans: <a href="/pricing">pricing</a>.</p>
            <h2>Can you use Grok Bot and Grok Build together?</h2>
            <p>Yes. Many operators use Grok Bot for always-on routines and Grok Build for repo-side drafts. One OpenQuok workspace can serve both. Isolate tokens per surface. Do not paste workspace tokens into public chat.</p>
            <p>You can also add Cursor, OpenClaw, Rakazo, Dots, Claude Duet, or Gemini Task when those surfaces fit. Browse the <a href="/agents">agents directory</a>.</p>
            <h2>Quick decision table</h2>
            <table class="blog-content-table" style="min-width: 75px;">
              <colgroup>
                <col style="min-width: 25px;">
                  <col style="min-width: 25px;">
                    <col style="min-width: 25px;">
                    </colgroup>
                    <tbody>
                      <tr>
                        <th colspan="1" rowspan="1">
                          <p>Your priority</p>
                        </th>
                        <th colspan="1" rowspan="1">
                          <p>Lean toward</p>
                        </th>
                        <th colspan="1" rowspan="1">
                          <p>Start here</p>
                        </th>
                      </tr>
                      <tr>
                        <td colspan="1" rowspan="1">
                          <p>Many named agents, one xAI cloud desktop</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>Grok Bot</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>
                            <a href="/agents/grok-bot">Grok Bot + OpenQuok</a>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="1" rowspan="1">
                          <p>Terminal next to code (unified CLI)</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>Grok Build</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>
                            <a href="/agents/grok-build">Grok Build + OpenQuok</a>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="1" rowspan="1">
                          <p>Grok Build desktop app in the repo</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>Cursor landing (MCP in app)</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>
                            <a href="/agents/cursor">Cursor + OpenQuok</a>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="1" rowspan="1">
                          <p>Migrate from Cursor CLI to Grok Build</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>Grok Build</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>
                            <a href="/docs/mcp-setup-guides/grok-build">Grok Build MCP setup</a>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="1" rowspan="1">
                          <p>Leave Grok Bot for a self-hosted Grok-style teammate</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>Rakazo</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>
                            <a href="/blog/best-grok-bot-alternatives-in-2026-for-openquok-social-scheduling">Best Grok Bot Alternatives</a>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="1" rowspan="1">
                          <p>Self-host + Telegram / WhatsApp / Slack</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>OpenClaw</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>
                            <a href="/blog/grok-bot-vs-openclaw-pick-your-openquok-social-scheduler-agent">Grok Bot vs OpenClaw</a>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="1" rowspan="1">
                          <p>OpenQuok publish-now, schedule, or draft + approve</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>Any surface</p>
                        </td>
                        <td colspan="1" rowspan="1">
                          <p>
                            <a href="/agents">Agents directory</a>
                          </p>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <h2>Next steps</h2>
                  <p>Already picked Grok Bot? Run the full second-brain workflow in the <a href="/blog/grokbot-second-brain-full-guide-openquok-full-prompts">Grokbot Second Brain guide</a>.</p>
                  <ol>
                    <li>
                      <p>Pick the surface that matches where you type each day.</p>
                    </li>
                    <li>
                      <p>Follow the Grok Bot, Grok Build, or Cursor guide.</p>
                    </li>
                    <li>
                      <p>Connect channels. Install <code>openquok-core</code> on Grok Bot, or add MCP on Grok Build or Cursor.</p>
                    </li>
                    <li>
                      <p>Send one real draft. Approve the row in OpenQuok before you add a second Bot or a second CLI habit.</p>
                    </li>
                  </ol>
```

---

## Checklist before publish

- [ ] **User published** + **Admin approved** in blog-manager.
- [ ] Cover `aa1a6c25-…-0.8801018709391152.jpg` unchanged.
- [ ] Three inline images present in `content` (`.139…png`, `.848…png`, `.624…png`).
- [ ] FAQ / HowTo / Product / Audience card pasted from sections above — not duplicated in `content`.
- [ ] Smoke: <a href="https://www.openquok.com/agents/grok-build">/agents/grok-build</a>, <a href="https://www.openquok.com/agents/cursor">/agents/cursor</a>, <a href="https://www.openquok.com/docs/mcp-setup-guides/grok-build">Grok Build docs</a>.