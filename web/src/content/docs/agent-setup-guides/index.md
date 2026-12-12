---
title: Overview - Setup Guides for different agents
description: Set up the OpenQuok CLI and skill on AI agent hosts (OpenClaw, Hermes, Grok Bot, Rakazo, OpenBot, MausBot, Tucano, OpenAI Dots, Meta Muse, ThinkRail, Orca, Manus, Cue, Gemini Task, Claude Duet, and more).
order: 0
lastUpdated: 2026-09-21
sidebar:
  label: Overview
---

<script>
import { Badge, Callout, CardGrid, LinkCard } from '$lib/ui/components/docs/mdx/index.js';
</script>

## What is in this section

The guide is for wiring <Badge text="@openquok/auto-cli" variant="experimental" /> into **agent runtimes**.

Each page covers where to install the skill, where the <Badge text="openquok" variant="default" /> must live, and auth patterns that work when the agent has no browser/desktop.

For **native MCP clients** (Cursor, Claude Code, Codex, VS Code Copilot), you can skip the CLI skill and connect directly to OpenQuok HTTP streaming with your programmatic <Badge text="opo_" variant="default" /> token. See <a href="/docs/getting-started-for-mcp">MCP introduction</a>.

## Copy-paste prompts

Every page below includes **blockquotes you can paste into chat** — not only shell commands. Use them in order:

1. **Install the skill** (after the global <Badge text="openquok" variant="default" /> CLI is on PATH):

<blockquote><p>Install the openquok-core skill from the official SKILL.md and confirm openquok auth:status works.</p></blockquote>

2. **Verify scheduling** (after auth):

<blockquote><p>List my connected channels, then draft a post for tomorrow at 10am — do not publish until I approve on OpenQuok.</p></blockquote>

3. **Studio skills** (map or documentary channels): use the one-message episode brief on <a href="/docs/other-skills">Other skills</a> — the agent confirms the full brief before research.

Each host guide repeats install and verify prompts in context (Telegram slash commands, cloud VMs, Secure VM, and so on).

<CardGrid>
<LinkCard title="OpenClaw" description="OpenClaw is a personal AI assistant you run on your own devices. Message it from Telegram, WhatsApp, or Slack." href="/docs/agent-setup-guides/openclaw" />
<LinkCard title="Hermes Agent" description="Hermes Agent runs on a laptop, a VPS, or serverless infrastructure. Talk to it from Telegram." href="/docs/agent-setup-guides/hermes" />
<LinkCard title="Grok Bot" description="Grok Bot teammates run on a persistent cloud computer. Message them from macOS, Windows, or iOS." href="/docs/agent-setup-guides/grok-bot" />
<LinkCard title="Rakazo" description="Self-host persistent bots with sandboxed computers. Add openquok-core and message from web, desktop, mobile, or Slack." href="/docs/agent-setup-guides/rakazo" />
<LinkCard title="OpenBot" description="Model-agnostic desktop and mobile workspace. Add openquok-core and schedule from multi-agent rooms on your computer." href="/docs/agent-setup-guides/openbot" />
<LinkCard title="MausBot" description="Free open-source desktop app for many bots. Add openquok-core and schedule with BYO Claude, Codex, or Grok CLIs." href="/docs/agent-setup-guides/mausbot" />
<LinkCard title="Tucano" description="Channel-based agent teams with routines and BYO harnesses. Add openquok-core where your scheduling agent runs the CLI." href="/docs/agent-setup-guides/tucano" />
<LinkCard title="Dots" description="OpenAI Dots are always-on agents in ChatGPT with a cloud computer. Message from ChatGPT, Slack, or Teams." href="/docs/agent-setup-guides/dots" />
<LinkCard title="ThinkRail" description="ThinkRail is a worktree IDE. Install openquok-core as a pi skill. Schedule posts. You approve on OpenQuok." href="/docs/agent-setup-guides/thinkrail" />
<LinkCard title="Orca" description="Orca is an open-source agent IDE. Install openquok-core for Claude Code or Codex in a worktree. You approve on OpenQuok." href="/docs/agent-setup-guides/orca" />
<LinkCard title="Codync" description="Free ACP host with phone approvals and group rooms. Add openquok-core on your bot sandbox." href="/docs/agent-setup-guides/codync" />
<LinkCard title="Meta Muse" description="Meta's consumer agent can build a custom OpenQuok connector from the public API. Optional CLI in the Secure VM." href="/docs/agent-setup-guides/meta-muse" />
<LinkCard title="Manus" description="Import openquok-core as a Manus Skill from GitHub or upload. Run the CLI on a Cloud Computer." href="/docs/agent-setup-guides/manus" />
<LinkCard title="Cue" description="Install openquok-core with Cue CLI on your agent computer. Schedule brand channels via official APIs." href="/docs/agent-setup-guides/cue" />
<LinkCard title="Gemini Task" description="Add OpenQuok as a custom Connected App (MCP) in the Gemini app. Use skills and task schedules for recurring drafts." href="/docs/agent-setup-guides/gemini" />
<LinkCard title="Claude Duet" description="Install openquok-core on Claude Duet’s virtual machine. Message from iOS, Android, or claude.ai." href="/docs/agent-setup-guides/claude-duet" />
</CardGrid>

## Related Section(s)

<CardGrid>
<LinkCard title="Introduction to OpenQuok CLI" description="Quick start, and overview" href="/docs/getting-started-for-cli" />
<LinkCard title="Other skills" description="Sibling skills (e.g. TikTok slideshow) that require openquok-core" href="/docs/other-skills" />
<LinkCard title="MCP setup guides" description="Step-by-step Cursor, Claude Code, Codex, and other client guides" href="/docs/mcp-setup-guides" />
<LinkCard title="MCP" description="Connect Cursor, Claude Code, and Codex without the CLI skill" href="/docs/getting-started-for-mcp" />
<LinkCard title="CLI authentication" description="OAuth device flow, programmatic tokens, and auth server URLs" href="/docs/getting-started-for-cli/authentication" />
<LinkCard title="CLI Usage" description="Command-by-command reference" href="/docs/cli-usages" />
</CardGrid>
