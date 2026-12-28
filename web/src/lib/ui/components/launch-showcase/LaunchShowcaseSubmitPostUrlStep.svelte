<script lang="ts">
	import type { ParsedSocialPostUrl } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';
	import { showcasePlatformLabel } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

	type Props = {
		postUrlInput: string;
		parsedPost: ParsedSocialPostUrl | null;
		/** Parent should clear `parsedPost` when the URL changes. */
		onPostUrlInput: (value: string) => void;
	};

	let { postUrlInput, parsedPost, onPostUrlInput }: Props = $props();
</script>

<section class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
	<h2 class="text-lg font-semibold text-base-content">Post URL</h2>
	<p class="mt-1 text-sm text-base-content/70">
		Paste a direct link to the post you want on the chart. We detect the platform and ask you to connect
		the matching account next.
	</p>
	<label class="form-control mt-4 w-full">
		<span class="label-text font-medium">Post URL</span>
		<input
			class="input input-bordered w-full font-mono text-sm"
			placeholder="https://x.com/you/status/..."
			value={postUrlInput}
			oninput={(e) => onPostUrlInput(e.currentTarget.value)}
		/>
	</label>
	{#if parsedPost}
		<p class="mt-2 text-sm text-base-content/70">
			Detected platform:
			<span class="badge badge-sm badge-outline ml-1">{showcasePlatformLabel(parsedPost.platform)}</span>
		</p>
	{/if}
</section>