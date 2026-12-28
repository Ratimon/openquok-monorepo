<script lang="ts">
	import { browser } from '$app/environment';

	import { copyToClipboard } from '$lib/utils/clipboard';
	import { buildSocialShareIntentUrl } from '$lib/utils/socialShareIntentUrls';
	import { toast } from '$lib/ui/sonner';
	import { icons } from '$data/icons';

	import * as Dialog from '$lib/ui/dialog';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		open?: boolean;
		channelLabel: string;
		profileUrl: string;
		pictureUrl?: string | null;
	};

	let {
		open = $bindable(false),
		channelLabel,
		profileUrl,
		pictureUrl = null
	}: Props = $props();

	let copyBusy = $state(false);

	const shareTitle = $derived(channelLabel.trim() || 'Social profile');

	function openShareWindow(network: 'x' | 'facebook' | 'linkedin'): void {
		if (!browser) return;
		const intentUrl = buildSocialShareIntentUrl(network, profileUrl, shareTitle);
		window.open(intentUrl, '_blank', 'noopener,noreferrer');
	}

	async function copyShareLink(): Promise<void> {
		if (copyBusy) return;
		copyBusy = true;
		try {
			const ok = await copyToClipboard(profileUrl);
			if (ok) toast.success('Profile link copied.');
			else toast.error('Could not copy link.');
		} finally {
			copyBusy = false;
		}
	}

	const socialButtons = [
		{ id: 'x' as const, label: 'Share on X', icon: icons.X.name },
		{ id: 'facebook' as const, label: 'Share on Facebook', icon: icons.Facebook.name },
		{ id: 'linkedin' as const, label: 'Share on LinkedIn', icon: icons.LinkedIn.name }
	];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-w-md gap-5 sm:max-w-md" showCloseButton>
		<div class="flex flex-col items-center text-center">
			{#if pictureUrl?.trim()}
				<img
					src={pictureUrl}
					alt=""
					class="h-16 w-16 rounded-full border border-base-300 object-cover"
					width="64"
					height="64"
				/>
			{/if}
			<Dialog.Header class="mt-3 space-y-1 text-center sm:text-center">
				<Dialog.Title class="text-xl">{channelLabel}</Dialog.Title>
				<Dialog.Description class="text-base-content/70">Share this social profile</Dialog.Description>
			</Dialog.Header>
		</div>

		<div class="flex justify-center gap-3">
			{#each socialButtons as network (network.id)}
				<button
					type="button"
					class={cn(
						'flex h-12 w-12 items-center justify-center rounded-xl border-2 border-base-content/15 bg-base-100 shadow-sm transition-colors hover:bg-base-200'
					)}
					aria-label={network.label}
					onclick={() => openShareWindow(network.id)}
				>
					<AbstractIcon name={network.icon} width="22" height="22" aria-hidden="true" />
				</button>
			{/each}
		</div>

		<div class="space-y-2">
			<p class="text-center text-xs font-medium text-base-content/55">or copy link</p>
			<div class="flex gap-2">
				<input
					type="text"
					class="input input-bordered input-sm min-w-0 flex-1 font-mono text-xs"
					readonly
					value={profileUrl}
					aria-label="Profile page link"
				/>
				<Button
					type="button"
					variant="primary"
					size="sm"
					class="shrink-0 gap-1.5"
					disabled={copyBusy}
					onclick={() => void copyShareLink()}
				>
					<AbstractIcon name={icons.Copy.name} width="14" height="14" aria-hidden="true" />
					Copy link
				</Button>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>