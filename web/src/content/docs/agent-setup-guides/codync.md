---
title: Codync
description: Install the OpenQuok CLI and openquok-core skill on the sandbox your Codync bot uses for shell commands.
order: 16
lastUpdated: 2026-12-12
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps, TabItem, Tabs } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Prerequisites

- Codync host on macOS, Windows, or Linux — the software is free and Apache 2.0 licensed.
- At least one bot with a connected ACP agent (Claude Code, Codex, or another supported CLI).
- Node.js on the sandbox where the bot runs shell commands when you install <Badge text="@openquok/auto-cli" variant="experimental" /> globally.

<p>Official product: <DocsExternalLink href="https://www.codync.dev/">Codync</DocsExternalLink></p>

## Installation

<Steps
	howToName="Installation for Codync"
	howToDescription="Install OpenQuok CLI on your bot sandbox and add openquok-core to its project folder."
>

### Install Codync and pair your phone

Install the Codync host from codync.dev on the computer your agents use. Create a bot and scan the pairing code from the menu bar or desktop app when you want iPhone chat and approval cards.

### Install the global OpenQuok CLI

On the sandbox the bot uses for terminal work (your Mac, an SSH server, or a Codync Cloud computer):

```bash
npm install -g @openquok/auto-cli@latest
openquok --version
```

Production auth uses the API at <Badge text="https://cli-auth.openquok.com" variant="new" /> and opens the browser on <Badge text="https://www.openquok.com/cli/device/verify" variant="new" />.

<Callout type="warning" title="CLI version update">
<p>Adding a skill does <strong>not</strong> change <Badge text="openquok --version" variant="default"/>. Run <Badge text="npm install -g @openquok/auto-cli@latest" variant="default"/> when you need a newer CLI.</p>
</Callout>

<h3 id="install-the-openquok-core-skill">Install the openquok-core skill</h3>

The skill file lives at <Badge text="agent/skills/openquok-core/SKILL.md" variant="path" /> in the monorepo. Point your scheduling bot at it from its project folder:

<Tabs items={["Ask your bot", "curl + folder", "Room handoff"]}>
<TabItem label="Ask your bot">

<p>After the global CLI is on PATH, message your bot:</p>

<blockquote><p>Install openquok-core from the official SKILL.md in my project folder and confirm openquok auth:status works.</p></blockquote>

</TabItem>
<TabItem label="curl + folder">

```bash
mkdir -p ~/openquok-core
curl -fsSL "https://raw.githubusercontent.com/Ratimon/openquok-monorepo/main/agent/skills/openquok-core/SKILL.md" \
  -o ~/openquok-core/SKILL.md
```

<p>Set the bot project folder to that path, or copy SKILL.md into the folder the bot already uses.</p>

</TabItem>
<TabItem label="Room handoff">

<p>Let a copy bot finish a brief in a group room, then @mention your scheduling bot to run openquok with the same folder and memory.</p>

</TabItem>
</Tabs>

### Authenticate

**Recommended:** ask the bot to log in to OpenQuok. It runs device OAuth on the sandbox; open the link, sign in if needed, and tap <strong>Authorize</strong>.

**Alternative for headless runs:** rotate a programmatic token from the <a href="https://www.openquok.com">OpenQuok dashboard</a> (<Badge text="Account" variant="default" /> → <Badge text="Settings" variant="default" /> → <Badge text="Developers" variant="default" /> → <Badge text="Access" variant="default" />):

```bash
export OPENQUOK_API_KEY=opo_your_programmatic_token
openquok auth:status
```

Credentials stay on the bot sandbox — not inside chat exports.

### Confirm the bot can run commands

After auth, ask your bot to run:

```bash
openquok integrations:list
```

You should see connected channels for your workspace.

</Steps>

## Copy-paste prompts

Paste into your host chat after setup. Start a **new** session when your product requires it.

**Install skill** (skip if you already imported openquok-core):

<blockquote><p>Install the openquok-core skill from the official SKILL.md and confirm openquok auth:status works.</p></blockquote>

**List channels:**

<blockquote><p>List my connected channels</p></blockquote>

**Draft for review:**

<blockquote><p>Draft a TikTok post for tomorrow at 10am — do not publish until I approve on OpenQuok.</p></blockquote>

## Rooms and routines

Run specialist bots in a group room for briefs or review, then message your scheduling bot to queue drafts with openquok-core. Use routines when you want weekday runs or webhook triggers. You approve on OpenQuok before anything goes live.

## ACP agents vs MCP in your editor

Codync runs coding agents through ACP on your sandbox. OpenQuok social scheduling still flows through openquok-core and the CLI for structured JSON and approval-friendly drafts. For in-editor MCP, see the MCP setup guides for Cursor, Claude Code, or OpenCode.

<Callout type="note" title="Not Grok Bot">
<p><a href="/agents/grok-bot">Grok Bot</a> is xAI’s managed cloud teammate. Codync is separate free host software you run on your computer. Pick the guide that matches your product.</p>
</Callout>

## Related

<CardGrid>
<LinkCard title="Codync integration" description="Landing page for Codync + OpenQuok" href="/agents/codync" />
<LinkCard title="MausBot" description="Another BYO multi-bot desktop pattern" href="/docs/agent-setup-guides/mausbot" />
<LinkCard title="Tucano" description="Channel-based agent teams with routines" href="/docs/agent-setup-guides/tucano" />
<LinkCard title="Introduction to OpenQuok CLI" description="Auth, commands, and workspace concepts" href="/docs/getting-started-for-cli" />
</CardGrid>