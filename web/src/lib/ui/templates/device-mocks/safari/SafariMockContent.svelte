<script lang="ts">
	import type { SafariMockContentId } from '$lib/ui/templates/device-mocks/safari/safariMock.types';
	import type { McpInstallSafariMockContentId } from '$lib/ui/templates/device-mocks/safari/mcpClientVerifyMockConfig';
	import type { McpVerifySafariMockContentId } from '$lib/ui/templates/device-mocks/safari/mcpClientVerifyMockConfig';

	import GrokBotDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/GrokBotDocsOverviewMock.svelte';
	import DotsDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/DotsDocsOverviewMock.svelte';
	import ManusDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/ManusDocsOverviewMock.svelte';
	import CueDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/CueDocsOverviewMock.svelte';
	import GeminiDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/GeminiDocsOverviewMock.svelte';
	import ClaudeDuetDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/ClaudeDuetDocsOverviewMock.svelte';
	import MetaMuseDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/MetaMuseDocsOverviewMock.svelte';
	import ThinkRailDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/ThinkRailDocsOverviewMock.svelte';
	import OrcaDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/OrcaDocsOverviewMock.svelte';
	import HermesDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/HermesDocsOverviewMock.svelte';
	import McpClientInstallMock from '$lib/ui/templates/device-mocks/safari/content/McpClientInstallMock.svelte';
	import McpClientVerifyMock from '$lib/ui/templates/device-mocks/safari/content/McpClientVerifyMock.svelte';
	import DirectoryOpenLaunchSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryOpenLaunchSiteSafariMock.svelte';
	import DirectoryDevhuntSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryDevhuntSiteSafariMock.svelte';
	import DirectoryAlternativeToSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryAlternativeToSiteSafariMock.svelte';
	import DirectoryStartupInspireSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryStartupInspireSiteSafariMock.svelte';
	import DirectoryTrustpilotSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryTrustpilotSiteSafariMock.svelte';
	import DirectoryIndieHubSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryIndieHubSiteSafariMock.svelte';
	import DirectoryNickLaunchesSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryNickLaunchesSiteSafariMock.svelte';
	import DirectoryFazierSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryFazierSiteSafariMock.svelte';
	import DirectoryTinyLaunchSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryTinyLaunchSiteSafariMock.svelte';
	import DirectoryPeerPushSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryPeerPushSiteSafariMock.svelte';
	import DirectoryUneedSiteSafariMock from '$lib/ui/templates/device-mocks/safari/content/DirectoryUneedSiteSafariMock.svelte';
	import ExternalSitePlaceholderSafariMock from '$lib/ui/templates/device-mocks/safari/content/ExternalSitePlaceholderSafariMock.svelte';
	import OpenclawDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/OpenclawDocsOverviewMock.svelte';
	import RakazoDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/RakazoDocsOverviewMock.svelte';
	import OpenbotDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/OpenbotDocsOverviewMock.svelte';
	import MausbotDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/MausbotDocsOverviewMock.svelte';
	import TucanoDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/TucanoDocsOverviewMock.svelte';
	import CodyncDocsOverviewMock from '$lib/ui/templates/device-mocks/safari/content/CodyncDocsOverviewMock.svelte';
	import ChromeWebStoreOpenQuokSafariMock from '$lib/ui/templates/device-mocks/safari/content/ChromeWebStoreOpenQuokSafariMock.svelte';

	type Props = {
		content?: SafariMockContentId;
	};

	let { content }: Props = $props();

	function isMcpVerifyContent(
		value: SafariMockContentId | undefined
	): value is McpVerifySafariMockContentId {
		return typeof value === 'string' && value.startsWith('mcp-verify-');
	}

	function isMcpInstallContent(
		value: SafariMockContentId | undefined
	): value is McpInstallSafariMockContentId {
		return typeof value === 'string' && value.startsWith('mcp-install-');
	}
</script>

{#if content === 'chrome-web-store-openquok'}
	<ChromeWebStoreOpenQuokSafariMock />
{:else if content === 'directory-site-peerpush'}
	<DirectoryPeerPushSiteSafariMock />
{:else if content === 'directory-site-uneed'}
	<DirectoryUneedSiteSafariMock />
{:else if content === 'directory-site-open-launch'}
	<DirectoryOpenLaunchSiteSafariMock />
{:else if content === 'directory-site-tinylaunch'}
	<DirectoryTinyLaunchSiteSafariMock />
{:else if content === 'directory-site-fazier'}
	<DirectoryFazierSiteSafariMock />
{:else if content === 'directory-site-devhunt'}
	<DirectoryDevhuntSiteSafariMock />
{:else if content === 'directory-site-nick-launches'}
	<DirectoryNickLaunchesSiteSafariMock />
{:else if content === 'directory-site-indiehub'}
	<DirectoryIndieHubSiteSafariMock />
{:else if content === 'directory-site-alternativeto'}
	<DirectoryAlternativeToSiteSafariMock />
{:else if content === 'directory-site-startupinspire'}
	<DirectoryStartupInspireSiteSafariMock />
{:else if content === 'directory-site-trustpilot'}
	<DirectoryTrustpilotSiteSafariMock />
{:else if content === 'external-site-placeholder'}
	<ExternalSitePlaceholderSafariMock />
{:else if content === 'openclaw-docs-overview'}
	<OpenclawDocsOverviewMock />
{:else if content === 'hermes-docs-overview'}
	<HermesDocsOverviewMock />
{:else if content === 'grok-bot-docs-overview'}
	<GrokBotDocsOverviewMock />
{:else if content === 'dots-docs-overview'}
	<DotsDocsOverviewMock />
{:else if content === 'meta-muse-docs-overview'}
	<MetaMuseDocsOverviewMock />
{:else if content === 'thinkrail-docs-overview'}
	<ThinkRailDocsOverviewMock />
{:else if content === 'orca-docs-overview'}
	<OrcaDocsOverviewMock />
{:else if content === 'manus-docs-overview'}
	<ManusDocsOverviewMock />
{:else if content === 'cue-docs-overview'}
	<CueDocsOverviewMock />
{:else if content === 'gemini-docs-overview'}
	<GeminiDocsOverviewMock />
{:else if content === 'claude-duet-docs-overview'}
	<ClaudeDuetDocsOverviewMock />
{:else if content === 'rakazo-docs-overview'}
	<RakazoDocsOverviewMock />
{:else if content === 'openbot-docs-overview'}
	<OpenbotDocsOverviewMock />
{:else if content === 'mausbot-docs-overview'}
	<MausbotDocsOverviewMock />
{:else if content === 'tucano-docs-overview'}
	<TucanoDocsOverviewMock />
{:else if content === 'codync-docs-overview'}
	<CodyncDocsOverviewMock />
{:else if isMcpInstallContent(content)}
	<McpClientInstallMock content={content} />
{:else if isMcpVerifyContent(content)}
	<McpClientVerifyMock content={content} />
{/if}
