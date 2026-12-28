<script lang="ts">
	import type { IntegrationCatalogItemProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
	import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
	import type { ShowcasePostPlatform } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

	import { icons } from '$data/icons';
	import { socialProviderIcon } from '$data/social-providers';
	import { showcasePlatformLabel } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';
	import OnboardingChannelStep from '$lib/ui/components/onboarding/OnboardingChannelStep.svelte';
	import { cn } from '$lib/ui/helpers/common';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import IntegrationChannelPicture from '$lib/ui/components/posts/IntegrationChannelPicture.svelte';

	type Props = {
		expectedPlatform: ShowcasePostPlatform | null;
		channelCatalogLoading: boolean;
		matchingConnectedChannels: ConnectedIntegrationProgrammerModel[];
		selectedIntegrationId: string;
		filteredCatalogProviders: IntegrationCatalogItemProgrammerModel[];
		onSelectIntegration: (integrationId: string) => void;
		onPickProvider: (identifier: string) => void;
	};

	let {
		expectedPlatform,
		channelCatalogLoading,
		matchingConnectedChannels,
		selectedIntegrationId,
		filteredCatalogProviders,
		onSelectIntegration,
		onPickProvider
	}: Props = $props();
</script>

<section class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
	<h2 class="text-lg font-semibold text-base-content">Connect channel</h2>
	<p class="mt-1 text-sm text-base-content/70">
		{#if expectedPlatform}
			Connect or choose the <strong>{showcasePlatformLabel(expectedPlatform)}</strong> account that published
			this post. Ownership is verified with your OAuth connection.
		{:else}
			Go back and enter a valid post URL.
		{/if}
	</p>

	{#if channelCatalogLoading}
		<p class="mt-4 flex items-center gap-2 text-sm text-base-content/70">
			<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
			Loading channels…
		</p>
	{:else if expectedPlatform}
		{#if matchingConnectedChannels.length > 0}
			<fieldset class="mt-4 space-y-2">
				<legend class="text-sm font-medium text-base-content">Connected accounts</legend>
				{#each matchingConnectedChannels as channel (channel.id)}
					<label
						class={cn(
							'flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors',
							selectedIntegrationId === channel.id
								? 'border-primary bg-primary/5'
								: 'border-base-300 hover:border-base-content/20'
						)}
					>
						<input
							type="radio"
							class="radio radio-primary radio-sm"
							name="submit-channel"
							checked={selectedIntegrationId === channel.id}
							onchange={() => onSelectIntegration(channel.id)}
						/>
						<IntegrationChannelPicture
							profilePictureUrl={channel.picture}
							integrationId={channel.id}
							alt=""
							class="size-9 rounded-full object-cover"
							fallbackIcon={socialProviderIcon(channel.identifier)}
						/>
						<span class="min-w-0 flex-1 truncate text-sm font-medium">{channel.display ?? channel.name}</span>
						<AbstractIcon
							name={socialProviderIcon(channel.identifier)}
							class="size-4 shrink-0 opacity-70"
							width="16"
							height="16"
						/>
					</label>
				{/each}
			</fieldset>
		{:else}
			<p class="mt-4 text-sm text-base-content/70">
				No {showcasePlatformLabel(expectedPlatform)} channel connected yet. Connect one below.
			</p>
		{/if}

		<div class="mt-6 border-t border-base-300 pt-4">
			{#if filteredCatalogProviders.length > 0}
				<OnboardingChannelStep
					providers={filteredCatalogProviders}
					directoryTiles={[]}
					loading={false}
					onPickProvider={onPickProvider}
					onPickDirectoryTile={() => {}}
				/>
			{:else}
				<p class="text-sm text-warning">
					This platform is not available for OAuth connect in your workspace right now.
				</p>
			{/if}
		</div>
	{/if}
</section>