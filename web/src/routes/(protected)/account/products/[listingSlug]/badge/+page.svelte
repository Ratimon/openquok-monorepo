<script lang="ts">
	import { page } from '$app/state';

	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { toast } from '$lib/ui/sonner';
	import { absoluteUrl, route } from '$lib/utils/path';

	const listingSlug = $derived(page.params.listingSlug ?? '');
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const productName = $derived(overview?.entry.productName ?? listingSlug);
	const publicUrl = $derived(
		listingSlug ? absoluteUrl(route(`${getRootPathPublicProducts()}/${listingSlug}`)) : ''
	);

	const badgeHtml = $derived(
		publicUrl
			? `<a href="${publicUrl}" title="${productName} on OpenQuok Social Chart" target="_blank" rel="noopener noreferrer"><img src="https://www.openquok.com/icons/openquok-badge.svg" alt="${productName} on OpenQuok" width="180" height="48" /></a>`
			: ''
	);

	async function copyEmbed() {
		if (!badgeHtml) return;
		try {
			await navigator.clipboard.writeText(badgeHtml);
			toast.success('Badge embed copied');
		} catch {
			toast.error('Could not copy embed code');
		}
	}
</script>

<h2 class="text-lg font-semibold">Badge</h2>
<p class="mt-1 text-sm text-base-content/70">
	Copy this HTML snippet to your site or launch materials. It links to your public chart listing.
</p>

<textarea
	class="textarea textarea-bordered mt-4 min-h-28 w-full font-mono text-xs"
	readonly
	value={badgeHtml}
	aria-label="Badge embed HTML"
></textarea>
<Button type="button" variant="primary" size="sm" class="mt-3" onclick={() => void copyEmbed()}>
	Copy embed code
</Button>