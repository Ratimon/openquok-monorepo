<script lang="ts">
	import { browser } from '$app/environment';

	import { getRootPathPublicProductDetail } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { copyToClipboard } from '$lib/utils/clipboard';
	import { buildSocialShareIntentUrl } from '$lib/utils/socialShareIntentUrls';
	import { absoluteUrl, url } from '$lib/utils/path';
	import { toast } from '$lib/ui/sonner';
	import { icons } from '$data/icons';

	import * as Dialog from '$lib/ui/dialog';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		open?: boolean;
		listingSlug: string;
		productName: string;
		tagline: string | null;
		logoUrl: string | null;
	};

	let { open = $bindable(false), listingSlug, productName, tagline, logoUrl }: Props = $props();

	let copyBusy = $state(false);

	const shareTitle = $derived(tagline?.trim() ? `${productName} — ${tagline.trim()}` : productName);

	const sharePageUrl = $derived.by(() => {
		const path = url(routePath());
		return absoluteUrl(path);
	});

	function routePath(): string {
		return `/${getRootPathPublicProductDetail(listingSlug)}`;
	}

	function openShareWindow(network: 'x' | 'facebook' | 'linkedin'): void {
		if (!browser) return;
		const intentUrl = buildSocialShareIntentUrl(network, sharePageUrl, shareTitle);
		window.open(intentUrl, '_blank', 'noopener,noreferrer');
	}

	async function copyShareLink(): Promise<void> {
		if (copyBusy) return;
		copyBusy = true;
		try {
			const ok = await copyToClipboard(sharePageUrl);
			if (ok) toast.success('Link copied to clipboard.');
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
			{#if logoUrl}
				<img
					src={logoUrl}
					alt=""
					class="h-16 w-16 rounded-xl border border-base-300 object-cover"
					width="64"
					height="64"
				/>
			{/if}
			<Dialog.Header class="mt-3 space-y-1 text-center sm:text-center">
				<Dialog.Title class="text-xl">{productName}</Dialog.Title>
				{#if tagline?.trim()}
					<Dialog.Description class="text-base-content/70">{tagline.trim()}</Dialog.Description>
				{/if}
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
					value={sharePageUrl}
					aria-label="Product page link"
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