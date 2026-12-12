<script lang="ts">
	import {
		OPENQUOK_CORE_SKILL_INSTALL_ORCA_GLOBAL,
		OPENQUOK_CORE_SKILL_INSTALL_ORCA_WORKTREE
	} from '$lib/content/constants/agents/cli-command-reference';

	import TerminalCommandMock from '$lib/ui/templates/device-mocks/terminal/TerminalCommandMock.svelte';

	const installCommands = `# Option A — global skill (all Orca projects on this machine)
${OPENQUOK_CORE_SKILL_INSTALL_ORCA_GLOBAL}

# Option B — skill scoped to the active git worktree
${OPENQUOK_CORE_SKILL_INSTALL_ORCA_WORKTREE}

# Authenticate — pick one option:

# Option 1: OAuth2 device flow (opens browser — pick workspace)
openquok auth:login

# Option 2: Programmatic token — generate from Developers → Access (headless / CI)
export OPENQUOK_API_KEY="opo_..."
openquok auth:status`;
</script>

<TerminalCommandMock
	code={installCommands}
	ariaLabel="Install openquok-core skill for Orca and authenticate with OAuth2 or a programmatic token"
/>