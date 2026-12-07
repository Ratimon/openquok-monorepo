<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	import { page } from '$app/state';

	import { publicLayoutPagePresenter } from '$lib/area-public/index';
	import { docsConfig } from '$lib/docs/constants';

	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import PublicArea from '$lib/ui/templates/PublicArea.svelte';
	import WebMcpPublicHost from '$lib/webmcp/WebMcpPublicHost.svelte';

	type Props = {
		children: Snippet;
		data: LayoutData;
	} & LayoutData;

	let { children, data }: Props = $props();

	let isLoggedIn = $derived(page.data?.isLoggedIn ?? data?.isLoggedIn ?? false);
	let navbarDesktopLinks = $derived(data?.navbarDesktopLinks ?? page.data?.navbarDesktopLinks ?? []);
	let navbarMobileLinks = $derived(data?.navbarMobileLinks ?? page.data?.navbarMobileLinks ?? []);
	let footerNavigationLinks = $derived(data?.footerNavigationLinks ?? page.data?.footerNavigationLinks ?? {});

	let companyNameVm = $derived(
		data?.companyNameVm ?? page.data?.companyNameVm ?? publicLayoutPagePresenter.companyNameVm ?? 'OpenQuok'
	);
	let companyLegalNameVm = $derived(
		data?.companyLegalNameVm ??
			page.data?.companyLegalNameVm ??
			publicLayoutPagePresenter.companyLegalNameVm ??
			companyNameVm
	);
	let companyYearVm = $derived(
		data?.companyYearVm ?? page.data?.companyYearVm ?? publicLayoutPagePresenter.companyYearVm ?? new Date().getFullYear().toString()
	);
	let companyAddressVm = $derived(
		data?.companyAddressVm ??
			page.data?.companyAddressVm ??
			publicLayoutPagePresenter.companyAddressVm ??
			''
	);
	let supportPhoneVm = $derived(
		data?.supportPhoneVm ??
			page.data?.supportPhoneVm ??
			publicLayoutPagePresenter.supportPhoneVm ??
			''
	);
	let supportEmailVm = $derived(
		data?.supportEmailVm ??
			page.data?.supportEmailVm ??
			publicLayoutPagePresenter.supportEmailVm ??
			''
	);
	let maintenanceMode = $derived(
		data?.maintenanceMode ?? page.data?.maintenanceMode ?? 'off'
	);
	let headerNavigationSchemaData = $derived(
		data?.headerNavigationSchemaData ?? page.data?.headerNavigationSchemaData
	);

	let publicWebMcpEnabled = $derived(docsConfig.site.webMcpEnabled === true);
</script>

<JsonLdHead schemaData={headerNavigationSchemaData} />

{#if maintenanceMode === 'banner'}
	<div class="bg-warning text-warning-content px-4 py-2 text-center text-sm" role="status">
		Scheduled maintenance is coming soon. Sign-in and publishing may pause for a short window.
	</div>
{/if}

<PublicArea
	{isLoggedIn}
	{navbarDesktopLinks}
	{navbarMobileLinks}
	{footerNavigationLinks}
	companyNameVm={companyNameVm}
	companyLegalNameVm={companyLegalNameVm}
	companyYearVm={companyYearVm}
	companyAddressVm={companyAddressVm}
	supportPhoneVm={supportPhoneVm}
	supportEmailVm={supportEmailVm}
>
	{@render children?.()}
</PublicArea>

{#if publicWebMcpEnabled}
	<WebMcpPublicHost />
{/if}
