<script lang="ts">
	import ProviderHttpUrlInput from '$lib/ui/components/posts/providers/ProviderHttpUrlInput.svelte';
	import { normalizeHttpUrlInputIfLikely } from '$lib/utils/normalizeHttpUrlInput';

	type Props = {
		postType?: 'post' | 'story';
		url?: string;
		isAiGenerated?: boolean;
		disabled?: boolean;
	};

	let {
		postType = $bindable('post'),
		url = $bindable(''),
		isAiGenerated = $bindable(false),
		disabled = false
	}: Props = $props();

	const showEmbeddedUrl = $derived(postType !== 'story');
	const showAiDisclosure = $derived(postType !== 'story');

	function normalizeEmbeddedUrlOnBlur() {
		const trimmed = url.trim();
		if (!trimmed) return;
		const normalized = normalizeHttpUrlInputIfLikely(trimmed);
		if (normalized !== url) url = normalized;
	}

	$effect(() => {
		if (postType === 'story' && isAiGenerated) {
			isAiGenerated = false;
		}
	});
</script>

<div class="space-y-4">
	<div class="space-y-1">
		<label class="text-xs font-medium text-base-content/70" for="fb-post-type">
			Post Type
		</label>
		<select
			id="fb-post-type"
			class="border-base-300 bg-base-100 w-full rounded-md border px-3 py-2 text-sm"
			bind:value={postType}
			{disabled}
		>
			<option value="post">Post</option>
			<option value="story">Story</option>
		</select>
		{#if postType === 'story'}
			<p class="text-xs text-base-content/50">
				Each attachment publishes as its own Story.
			</p>
		{/if}
	</div>

	{#if showEmbeddedUrl}
		<div class="space-y-1">
			<label class="text-xs font-medium text-base-content/70" for="fb-embedded-url">
				Embedded URL (only for text Post)
			</label>
			<ProviderHttpUrlInput
				id="fb-embedded-url"
				placeholder="https://example.com/article"
				bind:value={url}
				onblur={normalizeEmbeddedUrlOnBlur}
				{disabled}
			/>
			<p class="text-xs text-base-content/50">
				Optional link preview for text-only posts. Ignored when photos or video are attached.
			</p>
		</div>
	{/if}

	{#if showAiDisclosure}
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
						Applies Meta’s “AI info” self-disclosure on the Page post after publish.
					</span>
				</span>
			</label>
			<div
				class="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-base-content/80"
				role="note"
			>
				<strong class="font-medium text-base-content">When it matters.</strong>
				Meta may require disclosure for photorealistic AI video or realistic AI audio.
				Images can still receive automatic labels from file signals.
			</div>
		</div>
	{/if}
</div>