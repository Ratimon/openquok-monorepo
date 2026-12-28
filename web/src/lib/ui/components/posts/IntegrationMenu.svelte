<script lang="ts">
	import type { IconName } from '$data/icons';
	import type { CreateSocialPostChannelViewModel } from '$lib/area-protected/ProtectedHomePage.presenter.svelte';

	import { getContext } from 'svelte';

	import { copyToClipboard } from '$lib/utils/clipboard';
	import { toast } from '$lib/ui/sonner';
	import { icons } from '$data/icons';
	import { formatSocialProfileHandle } from '$data/social-providers';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import * as Collapsible from '$lib/ui/collapsible';
	import * as Popover from '$lib/ui/popover';
	import * as Tooltip from '$lib/ui/tooltip';
	import DeleteChannelModal from '$lib/ui/components/posts/DeleteChannelModal.svelte';
	import IntegrationChannelPicture from '$lib/ui/components/posts/IntegrationChannelPicture.svelte';
	import {
		ACTIVE_CHANNEL_LIMIT_TOOLTIP,
		channelCapKey,
		type ChannelCapContext
	} from '$lib/ui/components/channels/channelCapContext';
	import {
		postsLimitKey,
		SCHEDULING_LOCKED_BUTTON_CLASS,
		type PostsLimitContext
	} from '$lib/ui/components/posts/postsLimitContext';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		integration: CreateSocialPostChannelViewModel;
		workspaceId: string;
		providerIcon: (identifier: string) => IconName;
		continueSetupHref: (integration: CreateSocialPostChannelViewModel) => string;
		/** Opens the workspace create-post flow with this channel pre-selected. */
		onCreatePost?: (integration: CreateSocialPostChannelViewModel) => void;
		onMoveToGroup: (integration: CreateSocialPostChannelViewModel) => void;
		onEditTimeSlots: (integration: CreateSocialPostChannelViewModel) => void;
		onSetDisabled: (integrationId: string, disabled: boolean) => Promise<boolean>;
		onRemove: (integrationId: string) => Promise<boolean>;
		/** `chip`: compact pill for horizontal rows (e.g. account home). */
		variant?: 'card' | 'chip';
		/**
		 * Chip variant: show a small platform icon at the bottom-right of the profile image when a photo exists
		 * (calendar route); avoids duplicate icon when the avatar is already the platform fallback.
		 */
		showProviderBadge?: boolean;
	};

	let {
		integration,
		workspaceId,
		providerIcon,
		continueSetupHref,
		onCreatePost,
		onMoveToGroup,
		onEditTimeSlots,
		onSetDisabled,
		onRemove,
		variant = 'card',
		showProviderBadge = false
	}: Props = $props();

	const postsLimitCtx = getContext<PostsLimitContext | undefined>(postsLimitKey);
	const isCreatePostLocked = $derived(postsLimitCtx?.isCreatePostLocked() ?? false);
	const createPostLabel = $derived(
		postsLimitCtx?.createPostActionLabel('Create Post') ?? 'Create Post'
	);

	const channelCapCtx = getContext<ChannelCapContext | undefined>(channelCapKey);
	const enableBlockedAtActiveCap = $derived(
		integration.disabled && (channelCapCtx?.isActiveChannelLimitFull() ?? false)
	);

	const hasAvatarPhoto = $derived(Boolean(integration.picture?.trim()));

	const reconnectTooltip = 'Channel disconnected, click to reconnect.';
	const reconnectHref = $derived(
		integration.refreshNeeded && workspaceId ? continueSetupHref(integration) : null
	);
	const chipHandleTooltip = $derived(formatSocialProfileHandle(integration.display));
	const chipHoverTooltip = $derived(reconnectHref ? reconnectTooltip : chipHandleTooltip);

	function handleReconnectRowClick(event: MouseEvent) {
		if (!reconnectHref) return;
		const target = event.target as HTMLElement;
		if (target.closest('[data-channel-menu-chevron]')) return;
		event.preventDefault();
		window.location.href = reconnectHref;
	}

	function handleCreatePostClick() {
		if (!onCreatePost) return;
		menuOpen = false;
		const run = () => onCreatePost(integration);
		if (postsLimitCtx) {
			postsLimitCtx.tryCreatePost(run);
			return;
		}
		run();
	}

	let menuOpen = $state(false);
	let confirmRemoveOpen = $state(false);
	let busy = $state(false);

	async function handleCopyChannelId() {
		menuOpen = false;
		const copied = await copyToClipboard(integration.id);
		if (copied) {
			toast.success('Channel ID copied to clipboard');
		} else {
			toast.error('Could not copy to clipboard.');
		}
	}

	async function handleToggleDisabled() {
		if (integration.disabled && enableBlockedAtActiveCap) {
			channelCapCtx?.openActiveLimitUpgradeDialog();
			return;
		}
		busy = true;
		try {
			await onSetDisabled(integration.id, !integration.disabled);
		} finally {
			busy = false;
		}
	}

	async function handleRemove() {
		busy = true;
		try {
			const ok = await onRemove(integration.id);
			confirmRemoveOpen = false;
			if (ok) {
				menuOpen = false;
			}
		} finally {
			busy = false;
		}
	}

</script>

{#snippet channelActionBody()}
	<div class="flex flex-col gap-2">
		<div class="flex flex-wrap gap-2">
			{#if integration.disabled}
				<span class="badge badge-ghost badge-sm">
					Disabled
				</span>
			{/if}
			{#if integration.refreshNeeded}
				<span class="badge badge-warning badge-sm">
					Refresh needed
				</span>
			{/if}
		</div>
		{#if onCreatePost && integration.schedulable}
			<Button
				type="button"
				variant={isCreatePostLocked ? 'outline' : 'primary'}
				size="sm"
				class={cn(
					'w-full justify-start gap-2 sm:w-fit',
					isCreatePostLocked && SCHEDULING_LOCKED_BUTTON_CLASS
				)}
				disabled={busy}
				onclick={handleCreatePostClick}
			>
				<AbstractIcon
					name={isCreatePostLocked ? icons.Lock.name : icons.Megaphone.name}
					class={cn('size-4 shrink-0', !isCreatePostLocked && 'text-primary-content')}
					width="16"
					height="16"
				/>
				<span
					class={cn(
						'min-w-0 text-start text-xs leading-tight',
						!isCreatePostLocked && 'text-primary-content'
					)}
				>
					{createPostLabel}
				</span>
			</Button>
		{/if}
		{#if integration.inBetweenSteps && workspaceId}
			<Button
				href={continueSetupHref(integration)}
				size="sm"
				class="w-full justify-start gap-2 sm:w-fit"
			>
				<AbstractIcon name={icons.Settings.name} class="size-4 shrink-0" width="16" height="16" />
				<span class="min-w-0 text-start text-xs leading-tight">
					Complete setup
				</span>
			</Button>
		{:else if integration.refreshNeeded && workspaceId}
			<Button
				href={continueSetupHref(integration)}
				variant="warning"
				size="sm"
				class="w-full justify-start gap-2 sm:w-fit"
			>
				<AbstractIcon name={icons.RefreshCw.name} class="size-4 shrink-0" width="16" height="16" />
				<span class="min-w-0 text-start text-xs leading-tight">
					Reconnect channel
				</span>
			</Button>
		{/if}
		<Button
			type="button"
			variant="outline"
			size="sm"
			class="w-full justify-start gap-2 sm:w-fit"
			disabled={busy}
			onclick={handleCopyChannelId}
		>
			<AbstractIcon name={icons.Copy.name} class="size-4 shrink-0" width="16" height="16" />
			<span class="min-w-0 text-start text-xs leading-tight">
				Copy channel ID
			</span>
		</Button>
		<Button
			type="button"
			variant="outline"
			size="sm"
			class="w-full justify-start gap-2 sm:w-fit"
			disabled={busy}
			onclick={() => {
				menuOpen = false;
				onMoveToGroup(integration);
			}}
		>
			<AbstractIcon name={icons.UserPlus.name} class="size-4 shrink-0" width="16" height="16" />
			<span class="min-w-0 text-start text-xs leading-tight">
				Move / add to business profile
			</span>
		</Button>
		<Button
			type="button"
			variant="outline"
			size="sm"
			class="w-full justify-start gap-2 sm:w-fit"
			disabled={busy}
			onclick={() => {
				menuOpen = false;
				onEditTimeSlots(integration);
			}}
		>
			<AbstractIcon name={icons.Timer.name} class="size-4 shrink-0" width="16" height="16" />
			<span class="min-w-0 text-start text-xs leading-tight">
				Edit time slots
			</span>
		</Button>
		<Button
			type="button"
			variant="outline"
			size="sm"
			class="w-full justify-start gap-2 sm:w-fit"
			disabled={busy || enableBlockedAtActiveCap}
			onclick={handleToggleDisabled}
		>
			<AbstractIcon
				name={integration.disabled ? icons.CircleCheck.name : icons.Ban.name}
				class="size-4 shrink-0"
				width="16"
				height="16"
			/>
			<span class="min-w-0 text-start text-xs leading-tight">
				{integration.disabled ? 'Enable channel' : 'Disable channel'}
			</span>
		</Button>
		{#if integration.disabled && enableBlockedAtActiveCap}
			<p class="text-xs leading-snug text-base-content/60">
				{ACTIVE_CHANNEL_LIMIT_TOOLTIP}
			</p>
		{/if}
		<Button
			type="button"
			variant="red"
			size="sm"
			class="w-full justify-start gap-2 sm:w-fit"
			disabled={busy}
			onclick={() => {
				menuOpen = false;
				confirmRemoveOpen = true;
			}}
		>
			<AbstractIcon name={icons.Trash.name} class="size-4 shrink-0" width="16" height="16" />
			<span class="min-w-0 text-start text-xs leading-tight">Delete channel</span>
		</Button>
	</div>
{/snippet}

{#snippet refreshNeededAvatarOverlay()}
	{#if integration.refreshNeeded}
		<div
			class="absolute inset-0 z-[1] rounded-full bg-base-content/45"
			aria-hidden="true"
		></div>
		<div
			class="absolute inset-0 z-[2] flex items-center justify-center"
			aria-hidden="true"
		>
			<span
				class="flex size-5 items-center justify-center rounded-full bg-error text-[11px] font-bold leading-none text-error-content shadow-sm"
			>
				!
			</span>
		</div>
	{/if}
{/snippet}

{#snippet channelTriggerBody()}
	{#if showProviderBadge && hasAvatarPhoto}
		<div class="relative h-8 w-8 shrink-0">
			<div class="relative h-full w-full overflow-hidden rounded-full ring-1 ring-base-300/80">
				<IntegrationChannelPicture
					profilePictureUrl={integration.picture}
					integrationId={integration.id}
					alt=""
					class="h-full w-full object-cover"
					fallbackIcon={providerIcon(integration.identifier)}
				/>
				{@render refreshNeededAvatarOverlay()}
			</div>
			<span
				class="absolute -bottom-0.5 -right-0.5 z-[3] flex size-[14px] items-center justify-center rounded-full border border-base-300 bg-base-100 shadow-sm"
				aria-hidden="true"
			>
				<AbstractIcon
					name={providerIcon(integration.identifier)}
					class="size-2.5"
					width="10"
					height="10"
				/>
			</span>
		</div>
	{:else}
		<div class="relative h-8 w-8 shrink-0">
			<div class="relative h-full w-full overflow-hidden rounded-full ring-1 ring-base-300/80">
				<IntegrationChannelPicture
					profilePictureUrl={integration.picture}
					integrationId={integration.id}
					alt=""
					class="h-full w-full object-cover"
					fallbackIcon={providerIcon(integration.identifier)}
				/>
				{@render refreshNeededAvatarOverlay()}
			</div>
		</div>
	{/if}
	<div class="min-w-0 text-start">
		<div class="truncate text-sm font-medium text-base-content">
			{integration.name}</div>
	</div>
{/snippet}

{#snippet chipPopoverTrigger(tooltipProps: Record<string, unknown> = {})}
	{@const { class: tooltipClass, ...tooltipRest } = tooltipProps}
	<Popover.Trigger
		{...tooltipRest}
		class={cn(
			'flex max-w-[min(100%,14rem)] min-w-0 flex-1 items-center gap-2 rounded-none border-0 bg-transparent px-2 py-1.5 text-start outline-none hover:bg-base-200/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100',
			String(tooltipClass ?? ''),
			reconnectHref && 'cursor-pointer'
		)}
		aria-label={chipHoverTooltip ?? integration.name}
		onclick={handleReconnectRowClick}
	>
		{@render channelTriggerBody()}
		<span class="shrink-0" data-channel-menu-chevron>
			<AbstractIcon
				name={icons.ChevronDown.name}
				class="size-4 text-base-content/50 transition-transform duration-200 {menuOpen
					? 'rotate-180'
					: ''}"
				width="16"
				height="16"
			/>
		</span>
	</Popover.Trigger>
{/snippet}

{#if variant === 'chip'}
	<div
		class="inline-flex max-w-full items-stretch overflow-hidden rounded-full border border-base-300 bg-base-100 text-base-content shadow-sm"
	>
		<Popover.Root bind:open={menuOpen}>
			{#if chipHoverTooltip}
				<Tooltip.Provider delayDuration={200}>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: tooltipProps })}
								{@render chipPopoverTrigger(tooltipProps)}
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content side="top" sideOffset={6}>{chipHoverTooltip}</Tooltip.Content>
					</Tooltip.Root>
				</Tooltip.Provider>
			{:else}
				{@render chipPopoverTrigger()}
			{/if}
			<Popover.Content align="start" side="bottom" class="w-72 p-3">
				{@render channelActionBody()}
			</Popover.Content>
		</Popover.Root>
		<button
			type="button"
			class="flex shrink-0 items-center border-l border-base-300 bg-transparent px-2.5 outline-none hover:bg-base-200/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:opacity-50"
			disabled={busy}
			aria-label="Remove channel"
			onclick={() => (confirmRemoveOpen = true)}
		>
			<AbstractIcon
				name={icons.CircleX.name}
				class="size-4 text-base-content/45"
				width="16"
				height="16"
			/>
		</button>
	</div>
{:else}
	<div class="relative rounded-lg border border-base-300 bg-base-200/40">
		{#if integration.refreshNeeded && workspaceId}
			<a
				href={continueSetupHref(integration)}
				class="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md border border-base-300 bg-base-100 px-2 py-1 text-xs font-medium text-base-content shadow-sm hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
				aria-label="Reconnect channel for {integration.name}"
				title={reconnectTooltip}
			>
				<AbstractIcon name={icons.RefreshCw.name} class="size-3.5 shrink-0" width="14" height="14" />
				<span class="hidden sm:inline">Reconnect</span>
			</a>
		{/if}
		<Collapsible.Collapsible bind:open={menuOpen} class="w-full">
			<Collapsible.CollapsibleTrigger
				class="rounded-lg px-3 py-3"
				title={reconnectHref ? reconnectTooltip : undefined}
				aria-label={reconnectHref ? reconnectTooltip : undefined}
				onclick={handleReconnectRowClick}
			>
				<div class="flex min-w-0 flex-1 items-center gap-3">
					<div class="relative h-12 w-12 shrink-0 overflow-hidden rounded-md">
						<IntegrationChannelPicture
							profilePictureUrl={integration.picture}
							integrationId={integration.id}
							alt=""
							class="h-full w-full object-cover"
							fallbackIcon={providerIcon(integration.identifier)}
						/>
						{#if integration.refreshNeeded}
							<div
								class="absolute inset-0 z-[1] bg-base-content/45"
								aria-hidden="true"
							></div>
							<div
								class="absolute inset-0 z-[2] flex items-center justify-center"
								aria-hidden="true"
							>
								<span
									class="flex size-6 items-center justify-center rounded-full bg-error text-xs font-bold leading-none text-error-content shadow-sm"
								>
									!
								</span>
							</div>
						{/if}
					</div>
					<div class="min-w-0 text-start">
						<div class="truncate font-medium text-base-content">
							{integration.name}</div>
						<div class="truncate text-xs text-base-content/60">
							{integration.identifier}</div>
					</div>
				</div>
				<span class="shrink-0" data-channel-menu-chevron>
					<AbstractIcon
						name={icons.ChevronDown.name}
						class="size-4 transition-transform duration-200 {menuOpen ? 'rotate-180' : ''}"
						width="16"
						height="16"
					/>
				</span>
			</Collapsible.CollapsibleTrigger>
			<Collapsible.CollapsibleContent class="border-t border-base-300">
				<div class="flex flex-col gap-2 px-3 py-3">
					{@render channelActionBody()}
				</div>
			</Collapsible.CollapsibleContent>
		</Collapsible.Collapsible>
	</div>
{/if}

<DeleteChannelModal
	bind:open={confirmRemoveOpen}
	channelName={integration.name}
	{busy}
	onCancel={() => (confirmRemoveOpen = false)}
	onConfirm={handleRemove}
/>
