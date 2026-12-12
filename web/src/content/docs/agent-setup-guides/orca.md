---
title: Orca
description: Install the OpenQuok CLI and openquok-core skill in Orca worktrees.
order: 15
lastUpdated: 2026-12-12
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps, TabItem, Tabs } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Prerequisites

- <DocsExternalLink href="https://orca.dev/">Orca</DocsExternalLink> installed on macOS, Windows, or Linux. You need <Badge text="git" variant="default" /> on PATH.
- A git repository opened as an Orca project, with at least one worktree workspace.
- A coding agent harness in Orca (for example Claude Code or Codex) with your subscription already signed in.
- For OAuth device login: you can authorize the sign-in link on your phone when the agent asks you to log in.

<p class="not-prose flex justify-center">
  <img src="/docs/_assets/getting-started-for-cli/oauth-mobile-login.webp" alt="OAuth mobile login" />
</p>

## Installation

<Steps
	howToName="Installation for Orca"
	howToDescription="Install OpenQuok CLI and openquok-core in Orca (agent IDE with git worktrees)."
>

### Install Orca

Download Orca from the official docs and open a repository as a project.

<p>Install guide: <DocsExternalLink href="https://orca.dev/docs/install">Install — Orca Docs</DocsExternalLink>. Product overview: <DocsExternalLink href="https://orca.dev/docs">What is Orca?</DocsExternalLink>.</p>

### Install the global OpenQuok CLI

In an Orca terminal scoped to the worktree:

```bash
npm install -g @openquok/auto-cli@latest
openquok --version
```

Production auth uses the API at <Badge text="https://cli-auth.openquok.com" variant="new" /> and opens the browser on <Badge text="https://www.openquok.com/cli/device/verify" variant="new" />.

<Callout type="warning" title="CLI version update">
<p>Installing a skill or starting a new chat does <strong>not</strong> change <Badge text="openquok --version" variant="default"/>. Run <Badge text="npm install -g @openquok/auto-cli@latest" variant="default"/> in the worktree terminal when you need a newer CLI.</p>
</Callout>

<h3 id="install-the-openquok-core-skill">Install the openquok-core skill</h3>

The skill file lives at <Badge text="agent/skills/openquok-core/SKILL.md" variant="path" /> in the monorepo. For Claude Code and other harnesses that use the Agent Skills layout, install under <Badge text=".claude/skills" variant="path" />. Choose one path:

<Tabs items={["Global", "Worktree"]}>
<TabItem label="Global">

<p>Available to every Orca project on this machine:</p>

```bash
mkdir -p ~/.claude/skills/openquok-core
curl -fsSL "https://raw.githubusercontent.com/Ratimon/openquok-monorepo/main/agent/skills/openquok-core/SKILL.md" \
  -o ~/.claude/skills/openquok-core/SKILL.md
```

</TabItem>
<TabItem label="Worktree">

<p>Scoped to the active git worktree. Run from the worktree cwd:</p>

```bash
mkdir -p .claude/skills/openquok-core
curl -fsSL "https://raw.githubusercontent.com/Ratimon/openquok-monorepo/main/agent/skills/openquok-core/SKILL.md" \
  -o .claude/skills/openquok-core/SKILL.md
```

</TabItem>
</Tabs>

Start a <strong>new</strong> agent session after install so the harness reloads skill instructions. You can also ask in chat: <em>Install the openquok-core skill and confirm openquok auth:status works.</em>

### Authenticate

**Recommended:** ask the agent to log in to OpenQuok. It runs device OAuth; open the link on your phone, sign in if needed, and tap <strong>Authorize</strong>.

**Alternative for headless or scripted runs:** rotate a programmatic token from the <a href="https://www.openquok.com">OpenQuok dashboard</a> (<Badge text="Account" variant="default" /> → <Badge text="Settings" variant="default" /> → <Badge text="Developers" variant="default" /> → <Badge text="Access" variant="default" />):

```bash
export OPENQUOK_API_KEY=opo_your_programmatic_token
openquok auth:status
```

Credentials are stored on the machine that runs Orca — not in the chat transcript.

### Confirm the agent can run commands

After auth, ask:

```bash
openquok integrations:list
```

</Steps>

## Copy-paste prompts

Paste into your host chat after setup. Start a **new** session when your product requires it.

**Install skill** (skip if you already imported openquok-core):

<blockquote><p>Install the openquok-core skill from the official SKILL.md and confirm openquok auth:status works.</p></blockquote>

**List channels:**

<blockquote><p>List my connected channels</p></blockquote>

**Draft for review:**

<blockquote><p>Draft a TikTok post for tomorrow at 10am — do not publish until I approve on OpenQuok.</p></blockquote>

## Orca + OpenQuok notes

- <strong>CLI-first:</strong> openquok-core teaches shell commands in the worktree terminal. For MCP-only editor sessions see <a href="/docs/mcp-setup-guides/claude-code">Claude Code MCP</a> or <a href="/docs/mcp-setup-guides/cursor">Cursor MCP</a>.
- <strong>Orchestrator layout:</strong> run social scheduling in its own worktree. Do not mix channel lists into every parallel agent.
- <strong>Worktrees:</strong> keep social experiments on a dedicated branch. Merge when the copy is approved; delete the rest.
- <strong>Parallel agents:</strong> you can queue posts from one worktree while another agent ships code — credentials stay on the host that runs Orca.
- <strong>Bots:</strong> Orca Bots can ask for drafts; approve and publish on OpenQuok.
- <strong>Usage:</strong> harness quotas appear in Orca. OpenQuok charges are on <a href="/pricing">Pricing</a> only.
- <strong>Human approval:</strong> the agent can queue volume; you approve quality on OpenQuok before publish.

## Troubleshooting

- Skill not loading: confirm <Badge text="SKILL.md" variant="path" /> is under <Badge text="~/.claude/skills/openquok-core/" variant="path" /> or <Badge text=".claude/skills/openquok-core/" variant="path" /> and start a new chat.
- CLI not found: install <Badge text="@openquok/auto-cli" variant="experimental" /> in the same environment as the worktree terminal (including remote SSH hosts).
- Auth fails: run <Badge text="openquok auth:status" variant="default" /> in the worktree terminal and complete device login, or set <Badge text="OPENQUOK_API_KEY" variant="envBackend" />.

## Related

<CardGrid>
<LinkCard title="Orca landing" description="Schedule from parallel worktrees and approve on OpenQuok" href="/agents/orca" />
<LinkCard title="ThinkRail" description="Worktree IDE for the pi coding agent" href="/docs/agent-setup-guides/thinkrail" />
<LinkCard title="CLI getting started" description="Install the global CLI and authenticate" href="/docs/getting-started-for-cli" />
<LinkCard title="CLI authentication" description="OAuth device flow and programmatic tokens" href="/docs/getting-started-for-cli/authentication" />
<LinkCard title="Claude Code MCP" description="Editor-native OpenQuok tools without the CLI skill" href="/docs/mcp-setup-guides/claude-code" />
</CardGrid>