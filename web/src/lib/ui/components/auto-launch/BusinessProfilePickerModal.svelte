<script lang="ts">
	import type { AutoLaunchProductProfileDto } from '$lib/auto-launch/auto-launch.types';

	import { icons } from '$data/icons';
	import { formatBusinessProfileCompactLabel } from '$lib/auto-launch/utils/formatBusinessProfileCompactLabel';
	import { cn } from '$lib/ui/helpers/common';
	import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import * as Dialog from '$lib/ui/dialog';

	type Props = {
		open?: boolean;
		profiles: AutoLaunchProductProfileDto[];
		selectedProfileId?: string;
		title?: string;
		description?: string;
		emptyMessage?: string;
		onSelect?: (profileId: string) => void;
	};

	let {
		open = $bindable(false),
		profiles,
		selectedProfileId = '',
		title = 'Choose business profile',
		description = 'Pick a saved profile to attach this product listing.',
		emptyMessage = 'No profiles available to choose.',
		onSelect
	}: Props = $props();

	function profileInitial(name: string): string {
		return (name || 'P').trim().slice(0, 1).toUpperCase();
	}

	function websiteHost(websiteUrl: string | null | undefined): string | null {
		const raw = websiteUrl?.trim();
		if (!raw) return null;
		try {
			const host = new URL(raw).hostname.replace(/^www\./, '');
			return host || raw;
		} catch {
			return raw.length > 48 ? `${raw.slice(0, 45)}…` : raw;
		}
	}

	function choose(profileId: string): void {
		onSelect?.(profileId);
		open = false;
	}

	function profileDescriptionPlain(description: string | null | undefined): string | null {
		const raw = description?.trim();
		if (!raw) return null;
		const plain = stripHtmlToPlainText(raw).replace(/\s+/g, ' ').trim();
		return plain || null;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="flex max-h-[min(90vh,640px)] w-full max-w-[min(96vw,36rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
	>
		<Dialog.Header class="border-b border-base-300 px-4 py-3 sm:px-5">
			<Dialog.Title>{title}</Dialog.Title>
			<Dialog.Description class="text-sm text-base-content/70">
				{description}
			</Dialog.Description>
		</Dialog.Header>

		<ul class="min-h-0 flex-1 space-y-2 overflow-y-auto p-4 sm:p-5" role="listbox" aria-label="Business profiles">
			{#if profiles.length === 0}
				<li class="rounded-xl border border-dashed border-base-300 bg-base-200/30 px-4 py-6 text-center text-sm text-base-content/65">
					{emptyMessage}
				</li>
			{/if}
			{#each profiles as profile (profile.id)}
				{@const selected = profile.id === selectedProfileId}
				{@const host = websiteHost(profile.websiteUrl)}
				{@const descriptionPlain = profileDescriptionPlain(profile.description)}
				<li>
					<button
						type="button"
						role="option"
						aria-selected={selected}
						class={cn(
							'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
							selected
								? 'border-primary bg-primary/10 ring-1 ring-primary/30'
								: 'border-base-300 bg-base-100 hover:border-base-content/25 hover:bg-base-200/40'
						)}
						onclick={() => choose(profile.id)}
					>
						<div
							class={cn(
								'grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-base-300/80 bg-base-100 text-base font-semibold text-base-content/70',
								profile.logoUrl && 'border-transparent'
							)}
						>
							{#if profile.logoUrl}
								<img
									src={profile.logoUrl}
									alt=""
									class="size-full object-cover"
									width="48"
									height="48"
								/>
							{:else}
								<span aria-hidden="true">{profileInitial(profile.name)}</span>
							{/if}
						</div>
						<div class="min-w-0 flex-1">
							<p class="font-medium text-base-content">
								{formatBusinessProfileCompactLabel(profile.name, profile.tagline)}
							</p>
							{#if descriptionPlain}
								<p class="mt-0.5 line-clamp-2 text-sm text-base-content/70">
									{descriptionPlain}
								</p>
							{/if}
							{#if host}
								<p class="mt-1 truncate text-sm text-base-content/55" title={profile.websiteUrl ?? undefined}>
									{host}
								</p>
							{/if}
						</div>
						{#if selected}
							<AbstractIcon
								name={icons.Check.name}
								class="mt-0.5 size-5 shrink-0 text-primary"
								width="20"
								height="20"
							/>
						{/if}
					</button>
				</li>
			{/each}
		</ul>

		<Dialog.Footer class="border-t border-base-300 px-4 py-3 sm:px-5">
			<Button type="button" variant="outline" class="w-full sm:w-auto" onclick={() => (open = false)}>
				Cancel
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>