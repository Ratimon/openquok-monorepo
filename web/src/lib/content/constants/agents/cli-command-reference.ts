export type OpenquokCliCommandReferenceItem = {
	command: string;
	description: string;
	/** Pretty-printed post payload for `posts:create --json` rows (from openquok-core examples). */
	exampleJson?: string;
};

export type SkillInstallOption = {
	id: string;
	label: string;
	command: string;
};

const OPENQUOK_CORE_SKILL_GITHUB_TREE_URL =
	'https://github.com/Ratimon/openquok-monorepo/tree/main/agent';

const OPENQUOK_CORE_SKILL_RAW_URL =
	'https://raw.githubusercontent.com/Ratimon/openquok-monorepo/main/agent/skills/openquok-core/SKILL.md';

/** ClawHub slug after `clawhub skill publish` (matches SKILL.md frontmatter `name`). */
export const OPENQUOK_CORE_SKILL_CLAWHUB_SLUG = 'openquok-core';

/** Sibling skill for directory launch + directory SEO CLI/MCP workflows. */
export const OPENQUOK_DIRECTORY_LAUNCH_SKILL_CLAWHUB_SLUG = 'openquok-directory-launch';

/** OpenClaw: npx skills add on the agent package root (headless -y). */
export const OPENQUOK_CORE_SKILL_INSTALL_NPX = `npx skills add ${OPENQUOK_CORE_SKILL_GITHUB_TREE_URL} --skill openquok-core -y`;

/** OpenClaw: install from ClawHub registry (run from workspace directory). */
export const OPENQUOK_CORE_SKILL_INSTALL_CLAWHUB = `clawhub install ${OPENQUOK_CORE_SKILL_CLAWHUB_SLUG}`;

/** Hermes: install single-file SKILL.md via hermes skills install (name from frontmatter). */
export const OPENQUOK_CORE_SKILL_INSTALL_HERMES_CLI = `hermes skills install ${OPENQUOK_CORE_SKILL_RAW_URL}`;

/** Hermes: manual copy when hermes CLI is unavailable. */
export const OPENQUOK_CORE_SKILL_INSTALL_HERMES_CURL = `mkdir -p ~/.hermes/skills/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/.hermes/skills/openquok-core/SKILL.md`;

export const OPENCLAW_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'npx', label: 'npx', command: OPENQUOK_CORE_SKILL_INSTALL_NPX },
	{ id: 'clawhub', label: 'ClawHub', command: OPENQUOK_CORE_SKILL_INSTALL_CLAWHUB }
];

export const HERMES_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'hermes-cli', label: 'hermes CLI', command: OPENQUOK_CORE_SKILL_INSTALL_HERMES_CLI },
	{ id: 'curl', label: 'curl', command: OPENQUOK_CORE_SKILL_INSTALL_HERMES_CURL }
];

/** Grok Bot: ask the Bot to install the global CLI on its cloud computer. */
export const OPENQUOK_CORE_SKILL_INSTALL_GROK_BOT_ASK = `npm install -g @openquok/auto-cli@latest`;

/** Grok Bot: curl SKILL.md into durable workspace, then save as a skill named openquok-core. */
export const OPENQUOK_CORE_SKILL_INSTALL_GROK_BOT_CURL = `mkdir -p /workspace/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o /workspace/openquok-core/SKILL.md`;

export const GROK_BOT_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-bot', label: 'Ask the Bot', command: OPENQUOK_CORE_SKILL_INSTALL_GROK_BOT_ASK },
	{ id: 'curl', label: 'curl + Plugins', command: OPENQUOK_CORE_SKILL_INSTALL_GROK_BOT_CURL }
];

/** Rakazo: install the global CLI on the bot sandbox computer. */
export const OPENQUOK_CORE_SKILL_INSTALL_RAKAZO_ASK = `npm install -g @openquok/auto-cli@latest`;

/** Rakazo: fetch SKILL.md on the bot sandbox, then register as a bot skill. */
export const OPENQUOK_CORE_SKILL_INSTALL_RAKAZO_CURL = `mkdir -p ~/skills/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/skills/openquok-core/SKILL.md`;

export const RAKAZO_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-bot', label: 'Ask the bot', command: OPENQUOK_CORE_SKILL_INSTALL_RAKAZO_ASK },
	{ id: 'curl', label: 'curl + skill', command: OPENQUOK_CORE_SKILL_INSTALL_RAKAZO_CURL }
];

/** OpenBot: install the global CLI on the computer that runs OpenBot. */
export const OPENQUOK_CORE_SKILL_INSTALL_OPENBOT_ASK = `npm install -g @openquok/auto-cli@latest`;

/** OpenBot: fetch SKILL.md locally, then register it on the agent via Marketplace or create_skill. */
export const OPENQUOK_CORE_SKILL_INSTALL_OPENBOT_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

export const OPENBOT_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-agent', label: 'Ask the agent', command: OPENQUOK_CORE_SKILL_INSTALL_OPENBOT_ASK },
	{ id: 'curl', label: 'curl + skill', command: OPENQUOK_CORE_SKILL_INSTALL_OPENBOT_CURL }
];

/** MausBot: install the global CLI on the computer where the bot runs commands. */
export const OPENQUOK_CORE_SKILL_INSTALL_MAUSBOT_ASK = `npm install -g @openquok/auto-cli@latest`;

/** MausBot: fetch SKILL.md into a folder the bot can read (working folder or cloud computer). */
export const OPENQUOK_CORE_SKILL_INSTALL_MAUSBOT_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

export const MAUSBOT_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-bot', label: 'Ask your bot', command: OPENQUOK_CORE_SKILL_INSTALL_MAUSBOT_ASK },
	{ id: 'curl', label: 'curl + working folder', command: OPENQUOK_CORE_SKILL_INSTALL_MAUSBOT_CURL }
];

/** Tucano: ask the scheduling agent to install the global CLI on its computer or Linux box. */
export const OPENQUOK_CORE_SKILL_INSTALL_TUCANO_ASK = `npm install -g @openquok/auto-cli@latest`;

/** Tucano: fetch SKILL.md into a folder the agent can read. */
export const OPENQUOK_CORE_SKILL_INSTALL_TUCANO_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

export const TUCANO_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-agent', label: 'Ask your agent', command: OPENQUOK_CORE_SKILL_INSTALL_TUCANO_ASK },
	{ id: 'curl', label: 'curl + folder', command: OPENQUOK_CORE_SKILL_INSTALL_TUCANO_CURL }
];

/** Codync: install the global CLI on the sandbox where the bot runs commands. */
export const OPENQUOK_CORE_SKILL_INSTALL_CODYNC_ASK = `npm install -g @openquok/auto-cli@latest`;

/** Codync: fetch SKILL.md into the bot project folder. */
export const OPENQUOK_CORE_SKILL_INSTALL_CODYNC_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

export const CODYNC_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-bot', label: 'Ask your bot', command: OPENQUOK_CORE_SKILL_INSTALL_CODYNC_ASK },
	{ id: 'curl', label: 'curl + project folder', command: OPENQUOK_CORE_SKILL_INSTALL_CODYNC_CURL }
];

/** Dots: ask your dot to install the global CLI on its cloud computer. */
export const OPENQUOK_CORE_SKILL_INSTALL_DOTS_ASK = `npm install -g @openquok/auto-cli@latest`;

/** Dots: fetch SKILL.md on the dot cloud computer, then connect via ChatGPT plugins. */
export const OPENQUOK_CORE_SKILL_INSTALL_DOTS_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

export const DOTS_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-dot', label: 'Ask your dot', command: OPENQUOK_CORE_SKILL_INSTALL_DOTS_ASK },
	{ id: 'curl', label: 'curl + plugins', command: OPENQUOK_CORE_SKILL_INSTALL_DOTS_CURL }
];

/** ThinkRail / pi: global skill directory the in-process agent discovers. */
export const OPENQUOK_CORE_SKILL_INSTALL_THINKRAIL_GLOBAL = `mkdir -p ~/.pi/agent/skills/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/.pi/agent/skills/openquok-core/SKILL.md`;

/** ThinkRail: skill scoped to the active git worktree (project-local). */
export const OPENQUOK_CORE_SKILL_INSTALL_THINKRAIL_WORKTREE = `mkdir -p .pi/skills/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o .pi/skills/openquok-core/SKILL.md`;

export const THINKRAIL_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'global', label: 'Global (~/.pi)', command: OPENQUOK_CORE_SKILL_INSTALL_THINKRAIL_GLOBAL },
	{ id: 'worktree', label: 'Worktree (.pi/skills)', command: OPENQUOK_CORE_SKILL_INSTALL_THINKRAIL_WORKTREE }
];

/** Orca / Claude Code harness: global skill directory the agent discovers. */
export const OPENQUOK_CORE_SKILL_INSTALL_ORCA_GLOBAL = `mkdir -p ~/.claude/skills/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/.claude/skills/openquok-core/SKILL.md`;

/** Orca: skill scoped to the active git worktree (project-local). */
export const OPENQUOK_CORE_SKILL_INSTALL_ORCA_WORKTREE = `mkdir -p .claude/skills/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o .claude/skills/openquok-core/SKILL.md`;

export const ORCA_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'global', label: 'Global (~/.claude)', command: OPENQUOK_CORE_SKILL_INSTALL_ORCA_GLOBAL },
	{ id: 'worktree', label: 'Worktree (.claude/skills)', command: OPENQUOK_CORE_SKILL_INSTALL_ORCA_WORKTREE }
];

/** Meta Muse: ask Muse to build a custom connector from the public OpenAPI document (consumer agent). */
export const OPENQUOK_META_MUSE_CUSTOM_CONNECTOR_PROMPT = `Create a custom connector for OpenQuok using the public API spec at https://www.openquok.com/api/v1/openapi.json. Do not publish anything yet. First list my connected social accounts and the available scheduling operations.`;

/** Meta Muse Secure VM: install the global CLI inside Muse's isolated environment. */
export const OPENQUOK_CORE_SKILL_INSTALL_META_MUSE_CLI = `npm install -g @openquok/auto-cli@latest
openquok --version`;

/** Meta Muse Secure VM: fetch openquok-core SKILL.md for terminal workflows beside a custom connector. */
export const OPENQUOK_CORE_SKILL_INSTALL_META_MUSE_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

/** Manus: import the public skill folder from GitHub (Skills → + Add → Import from GitHub). */
export const OPENQUOK_CORE_SKILL_INSTALL_MANUS_GITHUB =
	'https://github.com/Ratimon/openquok-monorepo/tree/main/agent/skills/openquok-core';

/** Manus: install CLI on the project Cloud Computer or local Studio shell. */
export const OPENQUOK_CORE_SKILL_INSTALL_MANUS_CLI = `npm install -g @openquok/auto-cli@latest
openquok --version`;

/** Manus: fetch SKILL.md for Upload a skill or manual skill folder. */
export const OPENQUOK_CORE_SKILL_INSTALL_MANUS_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

export const MANUS_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'github', label: 'Import from GitHub', command: OPENQUOK_CORE_SKILL_INSTALL_MANUS_GITHUB },
	{ id: 'curl', label: 'SKILL.md + Upload', command: OPENQUOK_CORE_SKILL_INSTALL_MANUS_CURL },
	{ id: 'cli', label: 'CLI on Cloud Computer', command: OPENQUOK_CORE_SKILL_INSTALL_MANUS_CLI }
];

/** Cue: install openquok-core on the agent computer with Cue CLI. */
export const OPENQUOK_CORE_SKILL_INSTALL_CUE_FOLDER = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md
cue skill install ./openquok-core`;

export const OPENQUOK_CORE_SKILL_INSTALL_CUE_PUBLISH = `cue skill create ./openquok-core
# Optional — share on the Cue OS skill catalog when ready:
# cue skill upload <skill-id> ./openquok-core.tar.gz
# cue skill publish <skill-id>`;

export const OPENQUOK_CORE_SKILL_INSTALL_CUE_CLI = `npm install -g @openquok/auto-cli@latest
openquok --version`;

export const CUE_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'folder', label: 'cue skill install', command: OPENQUOK_CORE_SKILL_INSTALL_CUE_FOLDER },
	{ id: 'publish', label: 'Publish skill (optional)', command: OPENQUOK_CORE_SKILL_INSTALL_CUE_PUBLISH },
	{ id: 'cli', label: 'CLI on agent computer', command: OPENQUOK_CORE_SKILL_INSTALL_CUE_CLI }
];

export const META_MUSE_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{
		id: 'custom-connector',
		label: 'Custom connector',
		command: OPENQUOK_META_MUSE_CUSTOM_CONNECTOR_PROMPT
	},
	{ id: 'cli', label: 'CLI in Secure VM', command: OPENQUOK_CORE_SKILL_INSTALL_META_MUSE_CLI },
	{ id: 'skill-md', label: 'SKILL.md in VM', command: OPENQUOK_CORE_SKILL_INSTALL_META_MUSE_CURL }
];

/** Gemini Task: add OpenQuok under Connected Apps → Custom apps (MCP server URL from Developers → Access). */
export const OPENQUOK_GEMINI_CONNECTED_APP_MCP_HINT = `# In gemini.google.com → Settings → Connected Apps → Add a custom app
# Paste your OpenQuok MCP URL (includes your programmatic token in the path or use Advanced → headers)
# Example shape — copy the live URL from Developers → Access in your workspace:
https://www.openquok.com/api/v1/mcp/<your-token>`;

/** Gemini Task: reference openquok-core in a skill, then @-mention the skill in a task thread. */
export const OPENQUOK_GEMINI_SKILL_TASK_HINT = `# Save openquok-core instructions as a Gemini skill, then in Task mode:
# @your-skill Draft LinkedIn and X posts for tomorrow — list channels first, queue drafts only.`;

/** MCP-capable clients (Codex, Cursor, etc.): install openquok-core via npx skills add. */
export const MCP_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'npx', label: 'npx', command: OPENQUOK_CORE_SKILL_INSTALL_NPX }
];

/** OpenClaw / npx: sibling directory-launch skill (install after openquok-core). */
export const OPENQUOK_DIRECTORY_LAUNCH_SKILL_INSTALL_NPX = `npx skills add ${OPENQUOK_CORE_SKILL_GITHUB_TREE_URL} --skill openquok-directory-launch -y`;

export const OPENQUOK_DIRECTORY_LAUNCH_SKILL_INSTALL_CLAWHUB = `clawhub install ${OPENQUOK_DIRECTORY_LAUNCH_SKILL_CLAWHUB_SLUG}`;

export const DIRECTORY_LAUNCH_MCP_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'npx', label: 'npx', command: OPENQUOK_DIRECTORY_LAUNCH_SKILL_INSTALL_NPX },
	{
		id: 'clawhub',
		label: 'ClawHub',
		command: OPENQUOK_DIRECTORY_LAUNCH_SKILL_INSTALL_CLAWHUB
	}
];

export const OPENQUOK_CORE_SKILL_AUTH_SNIPPET = `# Install global CLI
npm install -g @openquok/auto-cli@latest
openquok --version

# Authenticate — pick one option:

# Option 1: OAuth2 device flow (opens browser — pick workspace)
openquok auth:login

# Option 2: Programmatic token — generate from Developers → Access (headless / CI)
export OPENQUOK_API_KEY="opo_..."
openquok auth:status`;

/** Claude Duet: ask Duet to install the global CLI on its virtual machine. */
export const OPENQUOK_CORE_SKILL_INSTALL_CLAUDE_DUET_ASK = `npm install -g @openquok/auto-cli@latest`;

/** Claude Duet: curl SKILL.md, then add openquok-core to Claude skills. */
export const OPENQUOK_CORE_SKILL_INSTALL_CLAUDE_DUET_CURL = `mkdir -p ~/openquok-core
curl -fsSL "${OPENQUOK_CORE_SKILL_RAW_URL}" \\
  -o ~/openquok-core/SKILL.md`;

export const CLAUDE_DUET_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{ id: 'ask-duet', label: 'Ask Claude Duet', command: OPENQUOK_CORE_SKILL_INSTALL_CLAUDE_DUET_ASK },
	{
		id: 'curl-skill',
		label: 'curl + Skills',
		command: OPENQUOK_CORE_SKILL_INSTALL_CLAUDE_DUET_CURL
	}
];

export const GEMINI_SKILL_INSTALL_OPTIONS: readonly SkillInstallOption[] = [
	{
		id: 'mcp-connected-app',
		label: 'Connected App (MCP)',
		command: OPENQUOK_GEMINI_CONNECTED_APP_MCP_HINT
	},
	{ id: 'skill-task', label: 'Skill in Task', command: OPENQUOK_GEMINI_SKILL_TASK_HINT },
	{ id: 'public-api', label: 'Public API token', command: OPENQUOK_CORE_SKILL_AUTH_SNIPPET }
];

/** Essential openquok commands for public agent landing pages (full list in agent skill docs). */
export const OPENQUOK_CLI_COMMAND_REFERENCE: readonly OpenquokCliCommandReferenceItem[] = [
	{
		command: 'openquok auth:login --json',
		description: 'Start device OAuth for agents; user then opens verification url in browser'
	},
	{
		command: 'openquok integrations:list',
		description: 'List connected social media accounts'
	},
	{
		command: 'openquok integrations:settings <integration-id>',
		description: 'Get platform-specific settings schema and posting rules'
	},
	{
		command: 'openquok upload <file>',
		description: 'Upload media and get a reusable id and path'
	},
	{
		command: 'openquok posts:create -c "…" -s "…" -i "<integration-id>"',
		description: 'Create and schedule a new post'
	},
	{
		command: 'openquok posts:list',
		description: 'List scheduled and draft posts'
	},
	{
		command: 'openquok posts:status <post-id> -s draft',
		description: 'Move a post between draft and scheduled before publish'
	},
	{
		command: 'openquok analytics:platform <integration-id> -d 30',
		description: 'Get analytics for an integration or channel'
	},
	{
		command: 'openquok analytics:post <post-id> -d 7',
		description: 'Get analytics for a specific published post'
	},
	{
		command: 'openquok plugs:catalog',
		description: 'List global plug types per provider (likes-threshold rules)'
	},
	{
		command: 'openquok plugs:list <integration-id>',
		description: 'List saved global plug rules on a connected channel'
	},
	{
		command:
			'openquok plugs:upsert <integration-id> --func autoPlugPost --fields \'[{"name":"likesAmount","value":"100"},{"name":"post","value":"Thanks!"}]\'',
		description: 'Create or update a channel-level plug rule (auto-reply when likes hit a threshold)'
	},
	{
		command: 'openquok plugs:activate <plug-id> --activated false',
		description: 'Enable or pause a global plug rule'
	}
] as const;
