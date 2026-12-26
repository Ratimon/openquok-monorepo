<script lang="ts">
	import type { PageData } from './$types';

	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { publicLaunchProductBySlugPagePresenter } from '$lib/area-public/index';
	import { authenticationRepository } from '$lib/user-auth/index';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import LaunchShowcasePublicProductPage from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductPage.svelte';

	type Props = { data: PageData };

	let { data }: Props = $props();

	const pagePresenter = publicLaunchProductBySlugPagePresenter;

	const shouldFetchOwnerPreviewOnClient = $derived(
		pagePresenter.shouldLoadOwnerPreviewOnClient({
			browser,
			deferOwnerPreviewLoad: data.deferOwnerPreviewLoad === true,
			serverProductVm: data.productVm
		})
	);

	$effect(() => {
		if (!shouldFetchOwnerPreviewOnClient) {
			pagePresenter.resetOwnerPreviewClientState();
			return;
		}

		const slug = (page.params.listingSlug ?? '').trim().toLowerCase();
		if (!slug) return;

		const organizationId = page.url.searchParams.get('organizationId')?.trim() || undefined;

		void pagePresenter.loadOwnerPreviewOnClient({
			listingSlug: slug,
			organizationId
		});
	});

	let productVm = $derived(data.productVm ?? pagePresenter.clientProductVm);
	let isLoggedIn = $derived(pagePresenter.resolveIsLoggedIn(data.isLoggedIn === true));

	$effect(() => {
		if (!browser) return;
		void authenticationRepository.checkAuth();
	});

	$effect(() => {
		const vm = productVm;
		if (!vm) return;

		pagePresenter.setLoggedInContext(isLoggedIn);
		void pagePresenter.workspaceOrganizationId;
		void authenticationRepository.currentUser?.id;
		pagePresenter.syncPostGroupPanels({
			productVm: vm,
			isLoggedIn,
			signInReturnPath: page.url.pathname + page.url.search,
			showComposer: !vm.isSharePreview
		});
	});

	let postGroupCommunityById = $derived(pagePresenter.postGroupCommunityBindingsByPostGroupId);

	let schemaData = $derived(data.schemaData);
	let loadingPreview = $derived(
		pagePresenter.loadingPreviewState({
			deferOwnerPreviewLoad: data.deferOwnerPreviewLoad === true,
			productVm
		})
	);
	let previewUnavailable = $derived(
		pagePresenter.previewUnavailableState({
			deferOwnerPreviewLoad: data.deferOwnerPreviewLoad === true,
			productVm
		})
	);
</script>

<JsonLdHead schemaData={schemaData ?? undefined} />

{#if productVm}
	<LaunchShowcasePublicProductPage
		{productVm}
		productReviewsVm={data.productReviewsVm ?? null}
		productUpdatesVm={data.productUpdatesVm ?? null}
		submitHref={pagePresenter.submitHref}
		showInternalBadges={pagePresenter.showInternalBadgesFor(productVm)}
		showPostGroupCommunity={productVm.status === 'approved'}
		{isLoggedIn}
		{postGroupCommunityById}
		signInReturnPath={page.url.pathname + page.url.search}
	/>
{:else if loadingPreview}
	<div class="flex min-h-[50vh] items-center justify-center bg-base-100">
		<p class="text-sm text-base-content/70">Loading your listing preview…</p>
	</div>
{:else if previewUnavailable}
	<div class="flex min-h-[50vh] items-center justify-center bg-base-100 px-4 text-center">
		<p class="text-sm text-base-content/70">
			Could not load this listing preview. Open it from Account → Products while signed in.
		</p>
	</div>
{:else}
	<div class="flex min-h-[50vh] items-center justify-center bg-base-100 px-4 text-center">
		<p class="text-sm text-base-content/70">
			Could not load this listing. It may be private or no longer available.
		</p>
	</div>
{/if}