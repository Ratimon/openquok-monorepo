<script lang="ts">
	import type {
		CreateSocialPostChannelViewModel,
		HomeChannelGroupViewModel,
		HomeChannelRowViewModel
	} from '$lib/channels/GetChannel.presenter.svelte';

	import { getContext } from 'svelte';

	import { CALENDAR_UNGROUPED_SENTINEL } from '$lib/posts';
	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { cn } from '$lib/ui/helpers/common';
	import {
		postsLimitKey,
		SCHEDULING_LOCKED_BUTTON_CLASS,
		type PostsLimitContext
	} from '$lib/ui/components/posts/postsLimitContext';

	import ChannelRows from '$lib/ui/components/channels/ChannelRows.svelte';

	type Props = {
		channelGroupSectionsVm: HomeChannelGroupViewModel[];
		channelRowsUngroupedVm: HomeChannelRowViewModel[];
		groupDetailsOpen: Record<string, boolean>;
		ungroupedDetailsOpen: boolean;
		workspaceId: string;
		continueSetupHref: (integration: CreateSocialPostChannelViewModel) => string;
		onCreatePostForGroup: (groupId: string) => void;
		onCreatePost: (preselectIntegrationId: string | null) => void;
		onGoToCalendar: (groupId: string | null) => void;
		onCreatePostForChannel: (integrationId: string) => void;
		onMoveToGroup: (integration: CreateSocialPostChannelViewModel) => void;
		onEditTimeSlots: (integration: CreateSocialPostChannelViewModel) => void;
		onSetDisabled: (id: string, disabled: boolean) => Promise<boolean>;
		onRemove: (id: string) => Promise<boolean>;
		onAddAnotherChannel: (identifier: string) => void;
		channelLimitFull?: boolean;
	};

	let {
		channelGroupSectionsVm,
		channelRowsUngroupedVm,
		groupDetailsOpen = $bindable(),
		ungroupedDetailsOpen = $bindable(),
		workspaceId,
		continueSetupHref,
		onCreatePostForGroup,
		onCreatePost,
		onGoToCalendar,
		onCreatePostForChannel,
		onMoveToGroup,
		onEditTimeSlots,
		onSetDisabled,
		onRemove,
		onAddAnotherChannel,
		channelLimitFull = false
	}: Props = $props();

	const postsLimitCtx = getContext<PostsLimitContext | undefined>(postsLimitKey);
	const isCreatePostLocked = $derived(postsLimitCtx?.isCreatePostLocked() ?? false);
	const isCalendarLocked = $derived(postsLimitCtx?.isCalendarLocked() ?? false);

	const createPostButtonClass = $derived(
		cn('shrink-0 gap-1.5', isCreatePostLocked && SCHEDULING_LOCKED_BUTTON_CLASS)
	);

	function tryCreatePostForGroup(groupId: string) {
		if (postsLimitCtx) {
			postsLimitCtx.tryCreatePost(() => onCreatePostForGroup(groupId));
			return;
		}
		onCreatePostForGroup(groupId);
	}

	function tryCreatePostAll(preselectIntegrationId: string | null) {
		if (postsLimitCtx) {
			postsLimitCtx.tryCreatePost(() => onCreatePost(preselectIntegrationId));
			return;
		}
		onCreatePost(preselectIntegrationId);
	}

	function tryGoToCalendar(groupId: string | null) {
		if (postsLimitCtx) {
			postsLimitCtx.tryOpenCalendar(() => onGoToCalendar(groupId));
			return;
		}
		onGoToCalendar(groupId);
	}
</script>

{#if channelGroupSectionsVm.length > 0}
	<div class="mt-4 space-y-2">
		<div>
			<h4 class="text-sm font-semibold text-base-content/80">Business profiles</h4>
			<p class="mt-0.5 text-xs text-base-content/60">
				Directory launches and listing progress are on the <span class="font-medium text-base-content/80">Products</span> tab.
			</p>
		</div>
		{#each channelGroupSectionsVm as group (group.id)}
			<details class="rounded-lg border border-base-300 bg-base-200/40"
				bind:open={groupDetailsOpen[group.id]}
			>
				<summary
					class="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 marker:hidden [&::-webkit-details-marker]:hidden"
				>
					<AbstractIcon
						name={icons.ChevronRight.name}
						class="size-4 shrink-0 text-base-content/70 transition-transform duration-200 {groupDetailsOpen[group.id]
							? 'rotate-90'
							: ''}"
						width="16"
						height="16"
					/>
					<span class="min-w-0 flex-1 truncate font-medium text-base-content">{group.name}</span>
					<Button
						type="button"
						size="sm"
						variant={isCreatePostLocked ? 'outline' : 'secondary'}
						class={createPostButtonClass}
						onclick={(e: MouseEvent) => {
							e.preventDefault();
							e.stopPropagation();
							tryCreatePostForGroup(group.id);
						}}
					>
						{#if isCreatePostLocked}
							<AbstractIcon name={icons.Lock.name} class="h-4 w-4" width="16" height="16" />
						{/if}
						{postsLimitCtx?.createPostActionLabel(`Create Post for ${group.name}`) ??
							`Create Post for ${group.name}`}
					</Button>
					<Button
						type="button"
						size="sm"
						variant="outline"
						class={cn('shrink-0 gap-1.5', isCalendarLocked && SCHEDULING_LOCKED_BUTTON_CLASS)}
						onclick={(e: MouseEvent) => {
							e.preventDefault();
							e.stopPropagation();
							tryGoToCalendar(group.id);
						}}
					>
						<AbstractIcon
							name={isCalendarLocked ? icons.Lock.name : icons.CalendarClock.name}
							class="h-4 w-4"
							width="16"
							height="16"
						/>
						{isCalendarLocked ? 'Upgrade for calendar' : 'Calendar'}
					</Button>
				</summary>
				<div class="border-t border-base-300 px-3 py-3">
					<ChannelRows
						rows={group.channelRows}
						{workspaceId}
						{channelLimitFull}
						{continueSetupHref}
						onCreatePost={onCreatePostForChannel}
						{onMoveToGroup}
						{onEditTimeSlots}
						{onSetDisabled}
						{onRemove}
						{onAddAnotherChannel}
					/>
				</div>
			</details>
		{/each}
	</div>
{/if}

{#if channelRowsUngroupedVm.length > 0}
	<div class="mt-4 space-y-2">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h4 class="text-sm font-semibold text-base-content/80">
				Not linked to a business profile
			</h4>
			<div class="flex flex-wrap items-center justify-end gap-2">
				<Button
					type="button"
					size="sm"
					variant={isCreatePostLocked ? 'outline' : 'primary'}
					class={createPostButtonClass}
					onclick={(e: MouseEvent) => {
						e.preventDefault();
						e.stopPropagation();
						tryCreatePostAll(null);
					}}
				>
					<AbstractIcon
						name={isCreatePostLocked ? icons.Lock.name : icons.Plus.name}
						class="h-4 w-4"
						width="16"
						height="16"
					/>
					{postsLimitCtx?.createPostActionLabel('Create Post') ?? 'Create Post'}
				</Button>
				<Button
					type="button"
					size="sm"
					variant="outline"
					class={cn('shrink-0 gap-1.5', isCalendarLocked && SCHEDULING_LOCKED_BUTTON_CLASS)}
					onclick={(e: MouseEvent) => {
						e.preventDefault();
						e.stopPropagation();
						tryGoToCalendar(CALENDAR_UNGROUPED_SENTINEL);
					}}
				>
					<AbstractIcon
						name={isCalendarLocked ? icons.Lock.name : icons.CalendarClock.name}
						class="h-4 w-4"
						width="16"
						height="16"
					/>
					{isCalendarLocked ? 'Upgrade for calendar' : 'Calendar'}
				</Button>
			</div>
		</div>
		<p class="text-sm text-base-content/70">
			Open a channel menu and choose
			<span class="font-medium text-base-content">Move / add to business profile</span> to link channels here.
			Create profiles and directory launches on the
			<span class="font-medium text-base-content">Products</span> tab.
		</p>
		{#if channelGroupSectionsVm.length === 0}
			<details class="rounded-lg border border-base-300 bg-base-200/40" bind:open={ungroupedDetailsOpen}>
				<summary
					class="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 marker:hidden [&::-webkit-details-marker]:hidden"
				>
					<AbstractIcon
						name={icons.ChevronRight.name}
						class="size-4 shrink-0 text-base-content/70 transition-transform duration-200 {ungroupedDetailsOpen
							? 'rotate-90'
							: ''}"
						width="16"
						height="16"
					/>
					<span class="font-medium text-base-content">Channels</span>
				</summary>
				<div class="border-t border-base-300 px-3 py-3">
					<ChannelRows
						rows={channelRowsUngroupedVm}
						{workspaceId}
						{channelLimitFull}
						{continueSetupHref}
						onCreatePost={onCreatePostForChannel}
						{onMoveToGroup}
						{onEditTimeSlots}
						{onSetDisabled}
						{onRemove}
						{onAddAnotherChannel}
					/>
				</div>
			</details>
		{:else}
			<div class="rounded-lg border border-base-300 bg-base-200/40 px-3 py-3">
				<ChannelRows
					rows={channelRowsUngroupedVm}
					{workspaceId}
					{channelLimitFull}
					{continueSetupHref}
					onCreatePost={onCreatePostForChannel}
					{onMoveToGroup}
					{onEditTimeSlots}
					{onSetDisabled}
					{onRemove}
					{onAddAnotherChannel}
				/>
			</div>
		{/if}
	</div>
{/if}
