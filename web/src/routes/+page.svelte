<script lang="ts">
	import type { PageData } from './$types';

	import { publicLayoutPagePresenter } from '$lib/area-public/index';
	import { buildSocialChartHomeHeroVm } from '$lib/launch-showcase/constants/socialChartHomeCopy';

	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import PublicArea from '$lib/ui/templates/PublicArea.svelte';
	import PublicSocialChartHomeDashboard from '$lib/ui/templates/launch-showcase/PublicSocialChartHomeDashboard.svelte';
	import PublicSocialChartHomeHero from '$lib/ui/templates/launch-showcase/PublicSocialChartHomeHero.svelte';

	type Props = {
		data: PageData;
	};

	let { data }: Props = $props();

	let isLoggedIn = $derived(data.isLoggedIn ?? false);
	let companyNameVm = $derived(data.companyNameVm ?? publicLayoutPagePresenter.companyNameVm);
	let companyLegalNameVm = $derived(
		data.companyLegalNameVm ?? publicLayoutPagePresenter.companyLegalNameVm ?? companyNameVm
	);
	let companyYearVm = $derived(data.companyYearVm ?? publicLayoutPagePresenter.companyYearVm);
	let companyAddressVm = $derived(
		data.companyAddressVm ?? publicLayoutPagePresenter.companyAddressVm ?? ''
	);
	let supportPhoneVm = $derived(data.supportPhoneVm ?? publicLayoutPagePresenter.supportPhoneVm ?? '');
	let supportEmailVm = $derived(data.supportEmailVm ?? publicLayoutPagePresenter.supportEmailVm ?? '');
	let footerNavigationLinks = $derived(data.footerNavigationLinks ?? {});

	let schemaData = $derived(data.schemaData);
	let chartVm = $derived(data.chartVm);
	let filters = $derived(data.filters);
	let homeHero = $derived(data.homeHero ?? buildSocialChartHomeHeroVm());
</script>

<JsonLdHead schemaData={schemaData} />

<PublicArea
	{isLoggedIn}
	{companyNameVm}
	{companyLegalNameVm}
	{companyYearVm}
	{companyAddressVm}
	{supportPhoneVm}
	{supportEmailVm}
	{footerNavigationLinks}
>
	<PublicSocialChartHomeHero
		hero={homeHero}
		{filters}
	/>

	<PublicSocialChartHomeDashboard
		rows={chartVm.rows}
		{filters}
		{isLoggedIn}
	/>
</PublicArea>