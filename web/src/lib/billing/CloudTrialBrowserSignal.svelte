<script lang="ts">
	import { onMount } from 'svelte';

	import { ensureCloudTrialBrowserSignal } from '$lib/billing/cloudTrial/cloudTrialBrowserSignal';

	onMount(() => {
		ensureCloudTrialBrowserSignal();
	});
</script>
