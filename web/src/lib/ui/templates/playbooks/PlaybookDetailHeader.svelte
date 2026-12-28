<script lang="ts">
	import type { StackDetailViewModel } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
	import type { CreatorListingHeroVm } from '$lib/extensions-hub/utils/buildCreatorExtensionsHubHeroVm';

	import { browser } from '$app/environment';

	import { resolvePublicPlaybookPath } from '$lib/area-public/utils/resolvePublicListingPaths';
	import { copyToClipboard } from '$lib/utils/clipboard';
	import { parseGithubRepoFromUrl } from '$lib/utils/github';
	import { url } from '$lib/utils/path';
	import {
		resolveStackListingHeaderSummary,
		resolveStackLicense,
		resolveStackVersion
	} from '$lib/extensions-hub/utils/resolveStackCatalogListingHeaderSummary';
	import { toast } from '$lib/ui/sonner';
	import { icons } from '$data/icons';
	import { externalLinkRelForHref } from '$lib/utils/externalLinkRel';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import BuildingBlockBookmarkButton from '$lib/ui/components/building-blocks/BuildingBlockBookmarkButton.svelte';
	import ListingCreatorAttribution from '$lib/ui/templates/extensions-hub/creator-detail/ListingCreatorAttribution.svelte';
	import PublicCreatorListingHero from '$lib/ui/templates/extensions-hub/creator-detail/PublicCreatorListingHero.svelte';
	import PublicListingDetailHeroTitle from '$lib/ui/templates/titles/PublicListingDetailHeroTitle.svelte';
	import SubjectRating from '$lib/ui/components/community/SubjectRating.svelte';
	import ListingDetailTagBadges from '$lib/ui/components/extensions-hub/ListingDetailTagBadges.svelte';
	import ListingDetailTypeBadges from '$lib/ui/components/extensions-hub/ListingDetailTypeBadges.svelte';
	import Stargazers from '$lib/ui/icons/Stargazers.svelte';

	type Props = {
		playbookVm: StackDetailViewModel;
		displayLikes: number;
		skillBuilderHref: string;
		onLike: () => void | Promise<void>;
		likeDisabled?: boolean;
		isBookmarked?: boolean;
		isLoggedIn?: boolean;
		onToggleBookmark?: (
			listingId: string,
			nextBookmarked: boolean
		) => Promise<{ ok: true; bookmarked: boolean } | { ok: false; error: string }>;
		communityEnabled?: boolean;
		submitRating?: (
			listingId: string,
			rating: number
		) => Promise<{ ok: true } | { ok: false; error: string }>;
		submittingRating?: boolean;
		onRatingSignInRequired?: () => void;
		onRatingUpgradeRequired?: () => void;
		openQuokHeroVm?: CreatorListingHeroVm | null;
		heroTitle?: string;
		/** When true, bookmark, category, rating, and actions render in the page sidebar. */
		useDetailSidebar?: boolean;
	};

	let {
		playbookVm,
		displayLikes,
		skillBuilderHref,
		onLike,
		likeDisabled = false,
		isBookmarked = false,
		isLoggedIn = false,
		onToggleBookmark,
		communityEnabled = true,
		submitRating,
		submittingRating = false,
		onRatingSignInRequired,
		onRatingUpgradeRequired,
		openQuokHeroVm = null,
		heroTitle,
		useDetailSidebar = false
	}: Props = $props();

	const detailHeroTitle = $derived(heroTitle ?? playbookVm.title);

	const headerSummary = $derived(resolveStackListingHeaderSummary(playbookVm));
	const displayVersion = $derived(resolveStackVersion(playbookVm));
	const displayLicense = $derived(resolveStackLicense(playbookVm));
	const githubRepo = $derived(parseGithubRepoFromUrl(playbookVm.sourceRepoUrl));

	async function handleShare() {
		const canonicalPath = resolvePublicPlaybookPath(playbookVm.owner, playbookVm.slug);
		const shareUrl = browser
			? window.location.href
			: canonicalPath
				? url(`/${canonicalPath}`)
				: url('/');
		if (browser && navigator.share) {
			try {
				await navigator.share({
					title: playbookVm.title,
					text: headerSummary ?? playbookVm.title,
					url: shareUrl
				});
				return;
			} catch {
				// fall through
			}
		}
		const ok = await copyToClipboard(shareUrl);
		if (ok) toast.success('Link copied to clipboard.');
		else toast.error('Could not copy link.');
	}
</script>

<header class="space-y-6 border-b border-base-content/10 pb-8">
	<div class="flex flex-wrap items-center gap-2">
		{#if !useDetailSidebar && playbookVm.category}
			<span class="badge badge-outline">
				{playbookVm.category.name}
			</span>
		{/if}
		<ListingDetailTypeBadges listingKind="stack" />
		{#if githubRepo}
			<Stargazers owner={githubRepo.owner} name={githubRepo.name} />
		{/if}
	</div>

	<div class="space-y-3">
		<div class="flex flex-wrap items-center gap-3">
			<PublicListingDetailHeroTitle
				title={detailHeroTitle}
				headingId="playbook-detail-heading"
			/>
			{#if !useDetailSidebar && onToggleBookmark}
				<BuildingBlockBookmarkButton
					listingId={playbookVm.id}
					listingKind="stack"
					{isBookmarked}
					{isLoggedIn}
					onToggle={onToggleBookmark}
				/>
			{/if}
		</div>
		{#if playbookVm.slug}
			<p class="font-mono text-sm text-base-content/60">{playbookVm.slug}</p>
		{/if}
		{#if headerSummary}
			<p class="text-lg text-base-content/75">{headerSummary}</p>
		{/if}
		<div class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-base-content/60">
			<ListingCreatorAttribution owner={playbookVm.owner} />
			{#if displayVersion}
				<span>v{displayVersion}</span>
			{/if}
			{#if displayLicense}
				<span>{displayLicense}</span>
			{/if}
		</div>
	</div>

	{#if !useDetailSidebar && submitRating}
		<SubjectRating
			subjectId={playbookVm.id}
			averageRating={playbookVm.averageRating}
			ratingsCount={playbookVm.ratingsCount}
			{isLoggedIn}
			{communityEnabled}
			{submitRating}
			submitting={submittingRating}
			onSignInRequired={onRatingSignInRequired}
			onUpgradeRequired={onRatingUpgradeRequired}
		/>
	{/if}

	{#if !useDetailSidebar}
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" size="sm" onclick={() => void onLike()} disabled={likeDisabled}>
				<AbstractIcon name={icons.Star.name} width="16" height="16" aria-hidden="true" />
				Like ({displayLikes})
			</Button>
			<Button variant="outline" size="sm" onclick={() => void handleShare()}>
				<AbstractIcon name={icons.Share2.name} width="16" height="16" aria-hidden="true" />
				Share
			</Button>
			<Button href={skillBuilderHref} variant="primary" size="sm">Customize this playbook</Button>
			{#if playbookVm.sourceRepoUrl}
				<Button
					href={playbookVm.sourceRepoUrl}
					variant="ghost"
					size="sm"
					target="_blank"
					rel={externalLinkRelForHref(playbookVm.sourceRepoUrl)}
				>
					Source repo
				</Button>
			{/if}
		</div>
	{/if}

	<ListingDetailTagBadges tags={playbookVm.tags} />

	{#if openQuokHeroVm}
		<PublicCreatorListingHero
			variant="inline"
			eyebrow={openQuokHeroVm.eyebrow}
			titleSegments={openQuokHeroVm.titleSegments}
			description={openQuokHeroVm.description}
			listingIcon={openQuokHeroVm.listingIcon}
			logoImageUrl={openQuokHeroVm.logoImageUrl}
			listingTitle={openQuokHeroVm.listingTitle}
			ctaText={openQuokHeroVm.ctaText}
			ctaHref={openQuokHeroVm.ctaHref}
			docsCtaText={openQuokHeroVm.docsCtaText}
			docsCtaHref={openQuokHeroVm.docsCtaHref}
		/>
	{/if}
</header>
