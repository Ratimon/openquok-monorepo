<script lang="ts">
	import LaunchShowcaseSubmitWizard from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitWizard.svelte';
	import { launchShowcaseSubmitPresenter } from '$lib/launch-showcase/index';

	const listingSlug = $derived(launchShowcaseSubmitPresenter.listingSlug);
</script>

<div class="mx-auto max-w-3xl px-4 py-8">
	<header class="mb-6">
		<h1 class="text-2xl font-semibold text-base-content">New launch</h1>
		<p class="mt-1 text-sm text-base-content/70">
			Your product page will live at
			<code class="text-xs">/products/{listingSlug || 'your-slug'}</code>
		</p>
	</header>

	<LaunchShowcaseSubmitWizard />
</div>