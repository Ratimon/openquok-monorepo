<script lang="ts">
	import { onMount } from 'svelte';

	import { page } from '$app/state';

	import { protectedAccountProductFaqPagePresenter } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { toast } from '$lib/ui/sonner';
	import Button from '$lib/ui/buttons/Button.svelte';
	import FaqEditor from '$lib/ui/components/FaqEditor.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	const pagePresenter = protectedAccountProductFaqPagePresenter;

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const listingSlug = $derived(page.params.listingSlug ?? '');
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const profileId = $derived(overview?.entry.productProfileId ?? null);

	const faqVm = $derived(
		pagePresenter.faqPageVm({
			listingSlug,
			entryStatus: overview?.entry.status
		})
	);

	onMount(() => {
		pagePresenter.syncProfilesLoad();
	});

	$effect(() => {
		pagePresenter.syncOpenEditComposer(profileId);
	});

	$effect(() => {
		void listingSlug;
		void pagePresenter.loadProductReviews(listingSlug);
	});

	$effect(() => {
		const profile = pagePresenter.editingProfileVm;
		const entry = overview?.entry;
		if (!profile || !entry) return;
		pagePresenter.syncFaqEditorSeed({
			profile,
			entry,
			reviewsSummary: pagePresenter.reviewsSummary
		});
	});

	async function saveFaq() {
		const result = await pagePresenter.saveFaq(pagePresenter.faqRows, workspaceId);
		if (result.ok) {
			toast.success('FAQ saved.');
		} else {
			toast.error(result.error);
		}
	}
</script>

<h2 class="text-lg font-semibold">FAQ</h2>
<p class="mt-1 text-sm text-base-content/70">
	These questions and answers appear in the <strong>FAQ</strong> tab on your public product page. Until you
	save custom copy here, visitors still see auto-generated basics built from your listing profile.
	{#if faqVm.publicFaqHref}
		Preview the live section at
		<InternalLink href={faqVm.publicFaqHref}>FAQ on your public page</InternalLink>.
	{/if}
</p>

<div class="mt-4 flex flex-wrap items-center justify-end gap-2">
	<Button
		type="button"
		variant="primary"
		size="sm"
		disabled={pagePresenter.saving}
		onclick={() => void saveFaq()}
	>
		{pagePresenter.saving ? 'Saving…' : 'Save FAQ'}
	</Button>
</div>

{#key pagePresenter.faqEditorKey}
	<div class="mt-3">
		<FaqEditor
			faqs={pagePresenter.faqRows}
			onChange={(items) => {
				pagePresenter.faqRows = items;
			}}
			label="Product page FAQ"
			description="Questions stay plain text. Answers support Visual or HTML source so you can link to chart tag pages, pricing, and other first-party URLs. Reorder with the arrows on each card."
			richTextAnswers={true}
		/>
	</div>
{/key}