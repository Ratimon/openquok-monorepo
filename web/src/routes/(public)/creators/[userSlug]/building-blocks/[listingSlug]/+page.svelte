<script lang="ts">
	import type { PageData } from './$types';
	import type { ListingCommentViewModel } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';

	import { onMount } from 'svelte';
	import { browser } from '$app/environment';

	import { toast } from '$lib/ui/sonner';
	import { getBillingPresenter } from '$lib/billing';
	import { planLimitsForTier } from 'openquok-common';
	import { getRootPathAccount } from '$lib/area-protected';
	import { authenticationRepository } from '$lib/user-auth';
	import { route, url } from '$lib/utils/path';

	import { publicBuildingBlockBySlugPagePresenter } from '$lib/area-public/index';
	import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
	import { showExtensionsHubBookmarkToast } from '$lib/extensions-hub';
	import { buildBuildingBlockCreatorListingHeroVm } from '$lib/extensions-hub/utils/buildCreatorExtensionsHubHeroVm';
	import { loadBuildingBlockDetailComponent } from '$lib/extensions-hub/utils/loadBuildingBlockDetailComponent';

	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import ListingHubBreadcrumb from '$lib/ui/components/extensions-hub/ListingHubBreadcrumb.svelte';
	import CommunityFeaturesLimitUpgradeModal from '$lib/ui/components/blog-post/CommunityFeaturesLimitUpgradeModal.svelte';
	import SubjectComments from '$lib/ui/components/community/SubjectComments.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';
	import BuildingBlockCard from '$lib/ui/templates/building-blocks/BuildingBlockCard.svelte';
	import BuildingBlockDetailSidebar from '$lib/ui/templates/building-blocks/BuildingBlockDetailSidebar.svelte';
	import PublicCreatorListingDetailGrid from '$lib/ui/templates/extensions-hub/creator-detail/PublicCreatorListingDetailGrid.svelte';

	type Props = { data: PageData };

	let { data }: Props = $props();

	let buildingBlockVm = $derived(data.buildingBlockVm);
	let relatedBuildingBlocksVm = $derived(data.relatedBuildingBlocksVm);
	let commentsVm = $derived((data.commentsVm ?? []) as ListingCommentViewModel[]);
	let schemaData = $derived(data.schemaData);
	let heroTitle = $derived(data.heroTitle);
	let isLoggedIn = $derived(authenticationRepository.isAuthenticated() || data.isLoggedIn === true);

	// /account/billing
	const rootPathAccount = getRootPathAccount();
	const accountBillingHref = url(`${route(rootPathAccount)}/billing`);

	// /building-blocks
	const rootPathPublicBuildingBlocks = getRootPathPublicBuildingBlocks();
	const buildingBlocksHubHref = url(route(rootPathPublicBuildingBlocks));

	let viewerCommunityFeaturesEnabled = $state<boolean | null>(null);
	let isBookmarked = $state(false);
	let showUpgradeModal = $state(false);
	let extraLikes = $state(0);
	let bookmarkCountDelta = $state(0);
	let expandedRelatedId = $state<string | null>(null);

	const communityEnabled = $derived(viewerCommunityFeaturesEnabled ?? true);
	let displayLikes = $derived(buildingBlockVm.likes + extraLikes);
	let displayBookmarkCount = $derived(
		Math.max(0, buildingBlockVm.bookmarkCount + bookmarkCountDelta)
	);

	$effect(() => {
		buildingBlockVm.id;
		bookmarkCountDelta = 0;
	});

	let creatorListingHeroVm = $derived(
		buildBuildingBlockCreatorListingHeroVm({
			title: buildingBlockVm.title,
			extensionType: buildingBlockVm.extensionType,
			logoImageUrl: buildingBlockVm.logoImageUrl,
			installCommandSkills: buildingBlockVm.installCommandSkills
		})
	);

	$effect(() => {
		if (!browser || !isLoggedIn) {
			viewerCommunityFeaturesEnabled = null;
			return;
		}
		let cancelled = false;
		void getBillingPresenter.loadOwnedAccountBillingVmStateless().then((vm) => {
			if (cancelled) return;
			viewerCommunityFeaturesEnabled = vm ? planLimitsForTier(vm.tier).community_features : false;
		});
		return () => {
			cancelled = true;
		};
	});

	onMount(() => {
		if (!browser || !buildingBlockVm?.id) return;
		void publicBuildingBlockBySlugPagePresenter.trackBuildingBlockView(buildingBlockVm.id);
	});

	async function handleToggleBookmark(listingId: string, nextBookmarked: boolean) {
		const result = await publicBuildingBlockBySlugPagePresenter.toggleBookmark(listingId, nextBookmarked);
		if (!result.ok) {
			toast.error(result.error);
			return result;
		}
		if (listingId === buildingBlockVm?.id) {
			isBookmarked = nextBookmarked;
			bookmarkCountDelta += nextBookmarked ? 1 : -1;
		}
		showExtensionsHubBookmarkToast(nextBookmarked, 'extension');
		return { ok: true as const, bookmarked: nextBookmarked };
	}

	async function handleLike() {
		const result = await publicBuildingBlockBySlugPagePresenter.trackBuildingBlockLike(buildingBlockVm.id);
		if (result.ok) {
			extraLikes += 1;
			toast.success('Thanks for the like!');
			return;
		}
		toast.error(result.error);
	}

	function handleExternalClick() {
		void publicBuildingBlockBySlugPagePresenter.trackBuildingBlockClick(buildingBlockVm.id);
	}

	function toggleRelatedExpanded(id: string) {
		expandedRelatedId = expandedRelatedId === id ? null : id;
	}

	const buildingBlockSidebarProps = $derived({
		extensionVm: { ...buildingBlockVm, bookmarkCount: displayBookmarkCount },
		displayLikes,
		onLike: handleLike,
		onExternalClick: handleExternalClick,
		likeDisabled: publicBuildingBlockBySlugPagePresenter.submittingLike,
		isBookmarked,
		isLoggedIn,
		onToggleBookmark: handleToggleBookmark,
		communityEnabled,
		submitRating: (listingId: string, rating: number) =>
			publicBuildingBlockBySlugPagePresenter.submitListingRating(listingId, rating),
		submittingRating: publicBuildingBlockBySlugPagePresenter.submittingRating,
		onRatingSignInRequired: () => {
			toast.error('Sign in to use community features.');
		},
		onRatingUpgradeRequired: () => {
			showUpgradeModal = true;
		}
	});
</script>

<JsonLdHead schemaData={schemaData} />

<SectionOuterContainer class="py-10 md:py-14">
	<PublicCreatorListingDetailGrid>
		{#snippet main()}
			<article class="min-w-0">
				<ListingHubBreadcrumb
					hubHref={buildingBlocksHubHref}
					hubLabel="Building Blocks"
					owner={buildingBlockVm.owner}
					pageTitle={buildingBlockVm.title}
					class="mb-4"
				/>
				{#await loadBuildingBlockDetailComponent(buildingBlockVm.extensionType) then { default: BuildingBlockDetail }}
					<BuildingBlockDetail
						extensionVm={buildingBlockVm}
						{heroTitle}
						{displayLikes}
						onLike={handleLike}
						onExternalClick={handleExternalClick}
						likeDisabled={publicBuildingBlockBySlugPagePresenter.submittingLike}
						{isBookmarked}
						{isLoggedIn}
						onToggleBookmark={handleToggleBookmark}
						communityEnabled={communityEnabled}
						openQuokHeroVm={creatorListingHeroVm}
						submitRating={(listingId, rating) =>
							publicBuildingBlockBySlugPagePresenter.submitListingRating(listingId, rating)}
						submittingRating={publicBuildingBlockBySlugPagePresenter.submittingRating}
						onRatingSignInRequired={() => {
							toast.error('Sign in to use community features.');
						}}
						onRatingUpgradeRequired={() => {
							showUpgradeModal = true;
						}}
						useDetailSidebar={true}
					>
						{#snippet detailSidebar()}
							<BuildingBlockDetailSidebar {...buildingBlockSidebarProps} />
						{/snippet}
					</BuildingBlockDetail>
				{/await}

				{#if relatedBuildingBlocksVm.length > 0}
					<section class="border-t border-base-content/10 py-10">
						<h2 class="mb-4 text-xl font-bold">
							Related extensions
						</h2>
						<ul class="space-y-4">
							{#each relatedBuildingBlocksVm as relatedVm (relatedVm.id)}
								<li>
									<BuildingBlockCard
										extensionVm={relatedVm}
										expanded={expandedRelatedId === relatedVm.id}
										onToggle={toggleRelatedExpanded}
										showBookmark={true}
										isBookmarked={false}
										{isLoggedIn}
										onToggleBookmark={handleToggleBookmark}
									/>
								</li>
							{/each}
						</ul>
					</section>
				{/if}

				<section class="border-t border-base-content/10 py-10">
					<SubjectComments
						{commentsVm}
						subjectId={buildingBlockVm.id}
						{isLoggedIn}
						submitComment={(params) =>
							publicBuildingBlockBySlugPagePresenter.submitListingComment({
								listingId: params.subjectId,
								content: params.content,
								parentId: params.parentId
							})}
						submittingComment={publicBuildingBlockBySlugPagePresenter.submittingComment}
						communityCommentsEnabled={communityEnabled}
						onUpgradeRequired={() => {
							showUpgradeModal = true;
						}}
					/>
				</section>
			</article>
		{/snippet}

		{#snippet sidebar()}
			<BuildingBlockDetailSidebar {...buildingBlockSidebarProps} />
		{/snippet}
	</PublicCreatorListingDetailGrid>
</SectionOuterContainer>

<CommunityFeaturesLimitUpgradeModal
	bind:open={showUpgradeModal}
	upgradeHref={accountBillingHref}
/>
