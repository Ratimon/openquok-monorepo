<script lang="ts">
	import InstagramTags from '$lib/ui/components/posts/providers/instagram/InstagramTags.svelte';

	import type { InstagramGraduationStrategy } from '$lib/ui/components/posts/providers/provider.types';

	type Props = {
		postType?: 'post' | 'story';
		collaborators?: string[];
		trialReel?: boolean;
		graduationStrategy?: InstagramGraduationStrategy;
		isAiGenerated?: boolean;
		disabled?: boolean;
	};

	let {
		postType = $bindable('post'),
		collaborators = $bindable([]),
		trialReel = $bindable(false),
		graduationStrategy = $bindable('MANUAL'),
		isAiGenerated = $bindable(false),
		disabled = false
	}: Props = $props();

	const showCollaborators = $derived(postType !== 'story');
	const showTrialReel = $derived(postType === 'post');

	const graduationStrategies: { value: InstagramGraduationStrategy; label: string }[] = [
		{ value: 'MANUAL', label: 'Manual' },
		{ value: 'SS_PERFORMANCE', label: 'Auto (based on performance)' }
	];
</script>

<div class="space-y-4">
	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="ig-post-type">
			Post Type</label>
		<select
			id="ig-post-type"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			bind:value={postType}
		>
			<option value="post">
				Post / Reel</option>
			<option value="story">
				Story</option>
		</select>
	</div>

	{#if showCollaborators}
		<InstagramTags
			label="Collaborators (max 3) - accounts can't be private"
			bind:value={collaborators}
			maxTags={3}
			placeholder="Add a tag and click enter"
		/>
	{/if}

	{#if showTrialReel}
		<label class="flex items-center gap-2 text-sm text-base-content/80">
			<input type="checkbox" class="checkbox checkbox-primary" bind:checked={trialReel} />
			Trial Reel (share only to non-followers first)
		</label>

		{#if trialReel}
			<div class="space-y-1">
				<label class="text-xs font-medium text-base-content/70" for="ig-graduation-strategy">
					Graduation Strategy</label>
				<select
					id="ig-graduation-strategy"
					class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
					bind:value={graduationStrategy}
				>
					{#each graduationStrategies as item (item.value)}
						<option value={item.value}>{item.label}</option>
					{/each}
				</select>
			</div>
		{/if}
	{/if}

	<div class="space-y-2">
		<div class="text-xs font-medium text-base-content/70">AI-generated content</div>
		<label class="flex items-start gap-2 text-sm text-base-content/80">
			<input
				type="checkbox"
				class="checkbox checkbox-primary checkbox-sm mt-0.5"
				bind:checked={isAiGenerated}
				{disabled}
			/>
			<span>
				<span class="block">Disclose AI-generated or AI-edited content</span>
				<span class="mt-0.5 block text-xs text-base-content/50">
					Applies Meta’s “AI info” self-disclosure.
				</span>
			</span>
		</label>
		<div
			class="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-base-content/80"
			role="note"
		>
			<strong class="font-medium text-base-content">When it matters.</strong>
			Meta can detect AI in your content. If you do not disclose it, reach may drop and Meta may
			restrict or ban your account.
		</div>
	</div>
</div>
