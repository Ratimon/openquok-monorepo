<script lang="ts">
	import type { PageData } from './$types';

	import { getRootPathPublicCreators } from '$lib/area-public/constants/getRootPathPublicCreators';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { url, route } from '$lib/utils/path';

	import * as Avatar from '$lib/ui/components/avatar';
	import ListingHubBreadcrumb from '$lib/ui/components/extensions-hub/ListingHubBreadcrumb.svelte';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import SupabaseUserAvatar from '$lib/ui/supabase/SupabaseUserAvatar.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import CreatorHubSubnav from '$lib/ui/templates/creators/CreatorHubSubnav.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';
	import SubSectionInnerContainer from '$lib/ui/layouts/SubSectionInnerContainer.svelte';
	import SubSectionOuterContainer from '$lib/ui/layouts/SubSectionOuterContainer.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	type Props = { data: PageData };

	let { data }: Props = $props();

	const creator = $derived(data.creator);
	const helpfulNotes = $derived(data.helpfulNotes);
	const displayName = $derived(data.displayName);
	const schemaData = $derived(data.schemaData);
	const username = $derived(creator.username ?? data.userSlug);

	const creatorsIndexHref = url(`/${getRootPathPublicCreators()}`);
</script>

<JsonLdHead schemaData={schemaData} />

<SectionOuterContainer class="bg-base-100">
	<SubSectionOuterContainer class="md:py-10">
		<SubSectionInnerContainer class="max-w-7xl py-8">
			<ListingHubBreadcrumb
				hubHref={creatorsIndexHref}
				hubLabel="Creators"
				pageTitle={`${displayName} — Helpful notes`}
				class="mb-6"
			/>
			<div class="mb-8 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
				<div class="flex flex-col gap-6 sm:flex-row sm:items-start">
					<Avatar.Root class="size-20 shrink-0 rounded-full">
						<SupabaseUserAvatar
							url={creator.avatarUrl}
							size={80}
							alt={displayName}
							imageOnly
						/>
						<Avatar.Fallback>
							{displayName.charAt(0).toUpperCase()}
						</Avatar.Fallback>
					</Avatar.Root>
					<div>
						<h1 class="mb-1 text-2xl font-bold">Helpful notes</h1>
						<p class="text-sm text-base-content/60">@{username} · {displayName}</p>
					</div>
				</div>
				<Button variant="outline" href={creatorsIndexHref}>All creators</Button>
			</div>

			<div class="mb-8">
				<CreatorHubSubnav {username} active="helpful-notes" />
			</div>

			{#if helpfulNotes.length === 0}
				<p
					class="rounded-2xl border border-dashed border-base-content/15 p-8 text-center text-base-content/70"
				>
					No community notes yet.
				</p>
			{:else}
				<ul class="space-y-4">
					{#each helpfulNotes as note (note.id)}
						<li class="rounded-2xl border border-base-300/80 bg-base-100 p-4 shadow-sm">
							<p class="whitespace-pre-wrap text-sm leading-relaxed text-base-content">
								{note.body}
							</p>
							<div
								class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/60"
							>
								<span>
									Score {note.score > 0 ? `+${note.score}` : note.score} · {note.ratingCount} ratings
								</span>
								<span aria-hidden="true">·</span>
								<span>{new Date(note.createdAt).toLocaleDateString()}</span>
								<span aria-hidden="true">·</span>
								<span>
									On
									<InternalLink
										href={route(`${getRootPathPublicProducts()}/${note.listingSlug}`)}
										class="link link-hover"
									>
										{note.productName}
									</InternalLink>
									{#if note.postTitle?.trim()}
										— {note.postTitle.trim()}
									{/if}
								</span>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</SubSectionInnerContainer>
	</SubSectionOuterContainer>
</SectionOuterContainer>