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

	let productVm = $derived(data.productVm);
	let isLoggedIn = $derived(pagePresenter.resolveIsLoggedIn(data.isLoggedIn === true));

	$effect(() => {
		if (!browser) return;
		void authenticationRepository.checkAuth();
	});

	$effect(() => {
		pagePresenter.setLoggedInContext(isLoggedIn);
		const vm = productVm;
		if (!vm) return;
		void pagePresenter.workspaceOrganizationId;
		void authenticationRepository.currentUser?.id;
		pagePresenter.syncPostGroupPanels({
			productVm: vm,
			isLoggedIn,
			signInReturnPath: page.url.pathname + page.url.search,
			showComposer: false
		});
	});

	let postGroupCommunityById = $derived(pagePresenter.postGroupCommunityBindingsByPostGroupId);

	let schemaData = $derived(data.schemaData);
</script>

<JsonLdHead {schemaData} />

{#if productVm}
	<LaunchShowcasePublicProductPage
		{productVm}
		submitHref={pagePresenter.submitHref}
		showInternalBadges={pagePresenter.showInternalBadgesFor(productVm)}
		showPostGroupCommunity={false}
		{isLoggedIn}
		{postGroupCommunityById}
	/>
{/if}