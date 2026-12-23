<script lang="ts">
	import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
	import type { FaqEditorItem } from '$lib/ui/components/FaqEditor.svelte';
	import type { LaunchProductFaqReviewsSummary } from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';

	import { onMount } from 'svelte';

	import { page } from '$app/state';

	import { businessProfileDataFormSchema } from '$lib/auto-launch/auto-launch.types';
	import { autoLaunchProductsPresenter } from '$lib/area-protected';
	import {
		launchShowcaseOwnerPresenter,
		launchShowcaseRepository
	} from '$lib/launch-showcase/index';
	import { buildAccountLaunchProductFaqSeedItems } from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';
	import {
		buildLiveProductHref,
		isLaunchShowcaseListingPublic
	} from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { toast } from '$lib/ui/sonner';
	import Button from '$lib/ui/buttons/Button.svelte';
	import FaqEditor from '$lib/ui/components/FaqEditor.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { url } from '$lib/utils/path';

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const listingSlug = $derived(page.params.listingSlug ?? '');
	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const profileId = $derived(overview?.entry.productProfileId ?? null);
	const editingProfile = $derived(autoLaunchProductsPresenter.editingProfileVm);

	let faqRows = $state<FaqEditorItem[]>([]);
	let faqEditorKey = $state('');
	let reviewsSummary = $state<LaunchProductFaqReviewsSummary | null>(null);
	let saving = $state(false);

	const isApproved = $derived(
		overview?.entry.status != null && isLaunchShowcaseListingPublic(overview.entry.status)
	);
	const publicFaqHref = $derived(
		isApproved && listingSlug
			? url(`${buildLiveProductHref(listingSlug)}#product-faq`)
			: null
	);

	onMount(() => {
		void autoLaunchProductsPresenter.loadProfiles();
	});

	$effect(() => {
		const id = profileId;
		if (!id) return;
		autoLaunchProductsPresenter.openEditComposer(id);
	});

	$effect(() => {
		const slug = listingSlug.trim().toLowerCase();
		if (!slug) {
			reviewsSummary = null;
			return;
		}
		let cancelled = false;
		void launchShowcaseRepository.getProductReviews(slug).then((vm) => {
			if (cancelled) return;
			if (vm?.summary?.reviewCount) {
				reviewsSummary = {
					reviewCount: vm.summary.reviewCount,
					averageRating: vm.summary.averageRating
				};
			} else {
				reviewsSummary = null;
			}
		});
		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		const profile = editingProfile;
		const entry = overview?.entry;
		if (!profile || !entry) return;

		const savedFaqs = profile.profileData.chart_product_faq;
		const hasSaved =
			Array.isArray(savedFaqs) && savedFaqs.some((row) => row.question.trim().length > 0);
		const reviewsKey = hasSaved
			? 'saved'
			: `${reviewsSummary?.reviewCount ?? 0}:${reviewsSummary?.averageRating ?? 'none'}`;
		const nextKey = `${profile.id}:${profile.updatedAt}:${reviewsKey}`;
		if (nextKey === faqEditorKey) return;

		faqEditorKey = nextKey;
		faqRows = buildAccountLaunchProductFaqSeedItems({
			productName: profile.name,
			slug: entry.slug,
			approvedAt: entry.approvedAt,
			websiteFollow: entry.websiteFollow,
			tagline: profile.tagline,
			description: profile.description,
			websiteUrl: profile.websiteUrl,
			profileData: profile.profileData,
			reviewsSummary
		});
	});

	function profileToPayload(profile: NonNullable<typeof editingProfile>): AutoLaunchProfileSavePayload {
		return {
			name: profile.name,
			tagline: profile.tagline,
			description: profile.description,
			websiteUrl: profile.websiteUrl,
			logoUrl: profile.logoUrl,
			profileData: businessProfileDataFormSchema.parse({
				...profile.profileData,
				chart_product_faq:
					faqRows.length > 0
						? faqRows.map((row) => ({
								question: row.question,
								answer: row.answer
							}))
						: null
			}),
			integrationCustomerId: profile.integrationCustomerId
		};
	}

	async function saveFaq() {
		if (!editingProfile) {
			toast.error('Profile not loaded yet.');
			return;
		}
		saving = true;
		try {
			const result = await autoLaunchProductsPresenter.saveProfile(profileToPayload(editingProfile));
			if (result.ok) {
				toast.success('FAQ saved.');
				if (workspaceId && overview?.entry.slug) {
					void launchShowcaseOwnerPresenter.loadOverview(workspaceId, overview.entry.slug);
				}
			} else {
				toast.error(result.error);
			}
		} finally {
			saving = false;
		}
	}
</script>

<h2 class="text-lg font-semibold">FAQ</h2>
<p class="mt-1 text-sm text-base-content/70">
	These questions and answers appear in the <strong>FAQ</strong> tab on your public product page. Until you
	save custom copy here, visitors still see auto-generated basics built from your listing profile.
	{#if publicFaqHref}
		Preview the live section at
		<InternalLink href={publicFaqHref}>FAQ on your public page</InternalLink>.
	{/if}
</p>

<div class="mt-4 flex flex-wrap items-center justify-end gap-2">
	<Button type="button" variant="primary" size="sm" disabled={saving} onclick={() => void saveFaq()}>
		{saving ? 'Saving…' : 'Save FAQ'}
	</Button>
</div>

{#key faqEditorKey}
	<div class="mt-3">
		<FaqEditor
			faqs={faqRows}
			onChange={(items) => {
				faqRows = items;
			}}
			label="Product page FAQ"
			description="Questions stay plain text. Answers support Visual or HTML source so you can link to chart tag pages, pricing, and other first-party URLs. Reorder with the arrows on each card."
			richTextAnswers={true}
		/>
	</div>
{/key}