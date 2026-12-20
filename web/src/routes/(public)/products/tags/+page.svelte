<script lang="ts">
	import type { PageData } from './$types';

	import {
		getRootPathPublicProducts,
		getRootPathPublicProductsTag
	} from '$lib/area-public/constants/getRootPathPublicProducts';
	import { route, url } from '$lib/utils/path';

	import { Card, CardHeader } from '$lib/ui/card';
	import Button from '$lib/ui/buttons/Button.svelte';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import PublicOpportunitiesHubBreadcrumb from '$lib/ui/templates/public-hub/PublicOpportunitiesHubBreadcrumb.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';
	import SubSectionInnerContainer from '$lib/ui/layouts/SubSectionInnerContainer.svelte';
	import SubSectionOuterContainer from '$lib/ui/layouts/SubSectionOuterContainer.svelte';

	type Props = { data: PageData };

	let { data }: Props = $props();

	let tags = $derived(data.tags);
	let schemaData = $derived(data.schemaData);
	let listingsBreadcrumb = $derived(data.listingsBreadcrumb);

	const hubHref = url(route(getRootPathPublicProducts()));

	function tagHref(slug: string): string {
		return url(route(getRootPathPublicProductsTag(slug)));
	}

	function productCountLabel(count: number): string {
		return count === 1 ? '1 product' : `${count} products`;
	}
</script>

<JsonLdHead {schemaData} />

<SectionOuterContainer class="bg-base-100">
	<SubSectionOuterContainer class="md:py-10">
		<SubSectionInnerContainer class="max-w-7xl py-8">
			<section class="flex flex-col gap-2">
				<div class="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
					<div class="space-y-2">
						<PublicOpportunitiesHubBreadcrumb
							kind={listingsBreadcrumb.kind}
							variant={listingsBreadcrumb.variant}
							categoryLabel={listingsBreadcrumb.categoryLabel}
							categorySlug={listingsBreadcrumb.categorySlug}
							tagLabel={listingsBreadcrumb.tagLabel}
						/>
						<h1 class="text-3xl font-bold">All tags</h1>
					</div>
					<Button variant="outline" href={hubHref}>View all products</Button>
				</div>

				{#if !tags.length}
					<p class="text-base-content/70">No product tags available yet.</p>
				{:else}
					<p class="mb-8 text-base-content/70">
						Tags come from each product profile. Open a tag to filter the live chart catalog.
					</p>
					<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
						{#each tags as tag (tag.slug)}
							<a href={tagHref(tag.slug)} class="block">
								<Card class="h-full transition-all hover:shadow-md">
									<CardHeader>
										<h2 class="text-xl font-semibold">{tag.label}</h2>
										<p class="text-sm text-base-content/70">
											{productCountLabel(tag.count)}
										</p>
									</CardHeader>
								</Card>
							</a>
						{/each}
					</div>
				{/if}
			</section>
		</SubSectionInnerContainer>
	</SubSectionOuterContainer>
</SectionOuterContainer>