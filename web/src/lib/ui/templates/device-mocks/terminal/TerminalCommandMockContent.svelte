<script lang="ts">
	import type { TerminalMockContentId } from '$lib/ui/templates/device-mocks/terminal/terminalMock.types';

	import OpenquokSkillInstallGrokBotMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallGrokBotMock.svelte';
	import OpenquokSkillInstallDotsMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallDotsMock.svelte';
	import OpenquokSkillInstallMetaMuseMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallMetaMuseMock.svelte';
	import OpenquokSkillInstallManusMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallManusMock.svelte';
	import OpenquokSkillInstallCueMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallCueMock.svelte';
	import OpenquokSkillInstallClaudeDuetMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallClaudeDuetMock.svelte';
	import OpenquokSkillInstallRakazoMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallRakazoMock.svelte';
	import OpenquokSkillInstallOpenbotMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallOpenbotMock.svelte';
	import OpenquokSkillInstallMausbotMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallMausbotMock.svelte';
	import OpenquokSkillInstallTucanoMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallTucanoMock.svelte';
	import OpenquokSkillInstallCodyncMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallCodyncMock.svelte';
	import OpenquokSkillInstallThinkrailMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallThinkrailMock.svelte';
	import OpenquokSkillInstallOrcaMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallOrcaMock.svelte';
	import OpenquokSkillInstallHermesMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallHermesMock.svelte';
	import OpenquokSkillInstallMock from '$lib/ui/templates/device-mocks/terminal/content/OpenquokSkillInstallMock.svelte';

	type Props = {
		content?: TerminalMockContentId;
	};

	let { content }: Props = $props();
</script>

{#if content === 'openquok-skill-install'}
	<OpenquokSkillInstallMock />
{:else if content === 'openquok-skill-install-hermes'}
	<OpenquokSkillInstallHermesMock />
{:else if content === 'openquok-skill-install-grok-bot'}
	<OpenquokSkillInstallGrokBotMock />
{:else if content === 'openquok-skill-install-dots'}
	<OpenquokSkillInstallDotsMock />
{:else if content === 'openquok-skill-install-meta-muse'}
	<OpenquokSkillInstallMetaMuseMock />
{:else if content === 'openquok-skill-install-thinkrail'}
	<OpenquokSkillInstallThinkrailMock />
{:else if content === 'openquok-skill-install-orca'}
	<OpenquokSkillInstallOrcaMock />
{:else if content === 'openquok-skill-install-manus'}
	<OpenquokSkillInstallManusMock />
{:else if content === 'openquok-skill-install-cue'}
	<OpenquokSkillInstallCueMock />
{:else if content === 'openquok-skill-install-claude-duet'}
	<OpenquokSkillInstallClaudeDuetMock />
{:else if content === 'openquok-skill-install-rakazo'}
	<OpenquokSkillInstallRakazoMock />
{:else if content === 'openquok-skill-install-openbot'}
	<OpenquokSkillInstallOpenbotMock />
{:else if content === 'openquok-skill-install-mausbot'}
	<OpenquokSkillInstallMausbotMock />
{:else if content === 'openquok-skill-install-tucano'}
	<OpenquokSkillInstallTucanoMock />
{:else if content === 'openquok-skill-install-codync'}
	<OpenquokSkillInstallCodyncMock />
{/if}
