<script lang="ts">
	/**
	 * Hub building-block detail: copy-paste agent prompts from listing.skill_metadata.copy_paste_prompts.
	 *
	 * Used on:
	 * - SkillBuildingBlockDetail.svelte (skills-only extensions)
	 * - BothBuildingBlockDetail.svelte (Skills tab)
	 */
	import type { ListingCopyPastePrompt } from '$lib/extensions-hub/utils/extensionsHubCopyPastePrompts';

	import TerminalCommandMock from '$lib/ui/templates/device-mocks/terminal/TerminalCommandMock.svelte';

	type Props = {
		prompts: ListingCopyPastePrompt[];
		/** Section intro; defaults to agent-chat guidance. */
		intro?: string;
	};

	let {
		prompts,
		intro = 'Paste into your local agent chat after install. For full STYLE SPEC blocks, use the setup doc linked above.'
	}: Props = $props();
</script>

{#if prompts.length > 0}
	<section class="border-b border-base-content/10 py-8">
		<h2 class="mb-2 text-lg font-semibold">Copy-paste prompts</h2>
		<p class="mb-6 text-sm text-base-content/70">{intro}</p>

		<div class="space-y-8">
			{#each prompts as prompt, index (`${prompt.label}-${index}`)}
				<div class="space-y-2">
					<h3 class="text-base font-semibold">{prompt.label}</h3>
					{#if prompt.description}
						<p class="text-sm text-base-content/70">{prompt.description}</p>
					{/if}
					<TerminalCommandMock
						code={prompt.text}
						language="shell"
						ariaLabel={`Copy-paste prompt: ${prompt.label}`}
						class="[&>div:last-child]:max-h-80 [&>div:last-child]:overflow-y-auto [&_pre]:font-sans [&_code]:font-sans"
					/>
				</div>
			{/each}
		</div>
	</section>
{/if}