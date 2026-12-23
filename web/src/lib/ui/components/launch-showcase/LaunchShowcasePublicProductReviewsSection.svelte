<script lang="ts">
	import { launchShowcaseProductReviewsPresenter } from '$lib/launch-showcase/LaunchShowcaseProductReviews.presenter.svelte';
	import { launchProductReviewStarLabel } from '$lib/launch-showcase/utils/format/launchProductReviewStarLabel';
	import type {
		LaunchShowcaseProductReviewViewModel,
		LaunchShowcaseProductReviewsPageViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { withAuthRedirectQuery } from '$lib/posts/utils/buildGuestComposerAuthHrefs';
	import { getRootPathSignin } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { absoluteUrl, route } from '$lib/utils/path';
	import { icons } from '$data/icons';
	import { toast } from '$lib/ui/sonner';
	import { cn, formatPassedTime } from '$lib/ui/helpers/common';

	import * as Dialog from '$lib/ui/dialog';
	import * as DropdownMenu from '$lib/ui/dropdown-menu';
	import * as Avatar from '$lib/ui/components/avatar';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import StarRatingRow from '$lib/ui/components/community/StarRatingRow.svelte';
	import SupabaseUserAvatar from '$lib/ui/supabase/SupabaseUserAvatar.svelte';
	import { Textarea } from '$lib/ui/textarea';

	type Props = {
		productName: string;
		productLogoUrl: string | null;
		listingSlug: string;
		initialReviewsPageVm?: LaunchShowcaseProductReviewsPageViewModel | null;
		isLoggedIn: boolean;
		signInReturnPath: string;
	};

	let {
		productName,
		productLogoUrl,
		listingSlug,
		initialReviewsPageVm = null,
		isLoggedIn,
		signInReturnPath
	}: Props = $props();

	const presenter = launchShowcaseProductReviewsPresenter;
	const signInHref = $derived(
		absoluteUrl(
			withAuthRedirectQuery(route(getRootPathSignin()), signInReturnPath)
		)
	);

	let draftRating = $state(0);
	let draftHoverRating = $state<number | null>(null);
	let composeOpen = $state(false);
	let composeBody = $state('');
	let replyDraftByReviewId = $state<Record<string, string>>({});
	let expandedReviewIds = $state<Record<string, boolean>>({});

	const pageVm = $derived(presenter.pageVm);
	const summary = $derived(pageVm?.summary);
	const reviews = $derived(pageVm?.reviews ?? []);

	const ratingHistogram = $derived.by(() => {
		const counts = [0, 0, 0, 0, 0];
		for (const review of reviews) {
			if (review.rating >= 1 && review.rating <= 5) {
				counts[review.rating - 1] += 1;
			}
		}
		return counts;
	});

	const maxRatingBucket = $derived(Math.max(1, ...ratingHistogram));

	/** Match community playbook rating: empty until hover or saved viewer rating. */
	const productInteractiveStarValue = $derived(
		draftHoverRating ?? pageVm?.viewerReview?.rating ?? 0
	);

	$effect(() => {
		presenter.seedPageVm(initialReviewsPageVm);
	});

	$effect(() => {
		const slug = listingSlug.trim().toLowerCase();
		if (!slug) return;
		void presenter.load(slug);
	});

	$effect(() => {
		const viewer = pageVm?.viewerReview;
		if (viewer) {
			draftRating = viewer.rating;
			composeBody = viewer.body ?? '';
		}
	});

	function authorLabel(author: LaunchShowcaseProductReviewViewModel['author']): string {
		return author.fullName?.trim() || author.username?.trim() || 'Member';
	}

	function makerReplyHint(): string | null {
		if (!summary || summary.reviewCount === 0) return null;
		const { makerRepliedReviewCount, reviewCount } = summary;
		if (makerRepliedReviewCount <= 0) return null;
		if (makerRepliedReviewCount >= reviewCount) {
			return `${productName} replied to every review so far.`;
		}
		return `${productName} gets notified, and replied to ${makerRepliedReviewCount} of ${reviewCount} reviews.`;
	}

	function openCompose(): void {
		if (!isLoggedIn) {
			toast.error('Sign in to leave a review.');
			return;
		}
		if (!pageVm?.viewerCanReview) {
			toast.error('Workspace members cannot review their own product.');
			return;
		}
		if (draftRating < 1) {
			draftRating = 5;
		}
		composeOpen = true;
	}

	async function handleInteractiveStarSelect(star: number): Promise<void> {
		draftRating = star;
		if (!isLoggedIn) {
			toast.error('Sign in to leave a review.');
			return;
		}
		if (!pageVm?.viewerCanReview) {
			toast.error('Workspace members cannot review their own product.');
			return;
		}
		const body = composeBody.trim();
		await presenter.saveReview(listingSlug, {
			rating: star,
			body: body.length > 0 ? body : ''
		});
	}

	async function submitCompose(): Promise<void> {
		const ok = await presenter.saveReview(listingSlug, {
			rating: draftRating,
			body: composeBody
		});
		if (ok) composeOpen = false;
	}

	async function submitReply(reviewId: string): Promise<void> {
		const body = replyDraftByReviewId[reviewId] ?? '';
		const ok = await presenter.saveMakerReply(listingSlug, reviewId, body);
		if (ok) {
			replyDraftByReviewId = { ...replyDraftByReviewId, [reviewId]: '' };
		}
	}

	function toggleExpanded(reviewId: string): void {
		expandedReviewIds = { ...expandedReviewIds, [reviewId]: !expandedReviewIds[reviewId] };
	}

	function isLongBody(body: string): boolean {
		return body.length > 220;
	}
</script>

<div class="mt-4">
	{#if presenter.loading && !pageVm}
		<p class="text-sm text-base-content/60">Loading reviews…</p>
	{:else if presenter.loadFailed && !pageVm}
		<div
			class="rounded-2xl border border-base-300/80 bg-base-100 p-4 sm:p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
		>
			<p class="text-sm text-base-content/70">Reviews could not be loaded right now.</p>
			<Button
				type="button"
				variant="outline"
				size="sm"
				onclick={() => void presenter.load(listingSlug.trim().toLowerCase())}
			>
				Try again
			</Button>
		</div>
	{:else if pageVm}
		<div class="rounded-2xl border border-base-300/80 bg-base-100 p-4 sm:p-6">
			<div class="grid gap-6 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto] lg:items-start">
				<div class="space-y-3 border-base-300/60 lg:border-r lg:pr-6">
					{#if summary && summary.averageRating != null}
						<p class="text-4xl font-semibold tabular-nums leading-none text-base-content">
							{summary.averageRating.toFixed(1)}
						</p>
						<div class="flex flex-wrap items-center gap-2">
							<StarRatingRow
								value={Math.round(summary.averageRating)}
								starSize={16}
								filledClass="text-warning"
								emptyClass="text-base-content/30"
							/>
							<span class="text-sm text-base-content/65">
								{summary.ratingCount}
								{summary.ratingCount === 1 ? 'rating' : 'ratings'}
							</span>
						</div>
					{:else}
						<p class="text-2xl font-semibold text-base-content">
							{summary?.reviewCount ?? 0}
							{(summary?.reviewCount ?? 0) === 1 ? 'review' : 'reviews'}
						</p>
						<p class="text-xs text-base-content/60">
							Average rating appears after {3} ratings.
						</p>
					{/if}
					{#if reviews.length > 0}
						<ul class="space-y-1 pt-1" aria-label="Rating breakdown">
							{#each [5, 4, 3, 2, 1] as stars (stars)}
								<li class="flex items-center gap-2 text-xs text-base-content/70">
									<span class="w-3 tabular-nums">{stars}</span>
									<div class="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-base-200">
										<div
											class="h-full rounded-full bg-warning transition-[width]"
											style:width={`${(ratingHistogram[stars - 1] / maxRatingBucket) * 100}%`}
										></div>
									</div>
									<span class="w-6 text-right tabular-nums">{ratingHistogram[stars - 1]}</span>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
				<div class="min-w-0 space-y-2">
					<p class="font-semibold text-base-content">
						Used {productName}? Add your review.
					</p>
					<ul class="space-y-1 text-sm text-base-content/65">
						{#if makerReplyHint()}
							<li class="flex items-start gap-2">
								<AbstractIcon name={icons.MessageCircle.name} width="16" height="16" class="mt-0.5 text-warning" />
								<span>{makerReplyHint()}</span>
							</li>
						{/if}
						<li class="flex items-start gap-2">
							<AbstractIcon name={icons.Timer.name} width="16" height="16" class="mt-0.5 text-warning" />
							<span>A star rating is enough. A few words help even more.</span>
						</li>
					</ul>
					<div class="space-y-1 pt-1">
						<StarRatingRow
							value={productInteractiveStarValue}
							interactive
							starSize={22}
							disabled={presenter.submittingReview}
							ariaLabel={`Rate ${productName}`}
							filledClass="text-warning"
							emptyClass="text-base-content/30"
							onHover={(star) => (draftHoverRating = star)}
							onSelect={(star) => void handleInteractiveStarSelect(star)}
						/>
						{#if productInteractiveStarValue >= 1}
							<p class="text-sm text-base-content/70">
								{launchProductReviewStarLabel(productInteractiveStarValue)}
							</p>
						{/if}
						{#if !isLoggedIn}
							<p class="text-xs text-base-content/60">Sign in to save a star rating.</p>
						{:else if !pageVm.viewerCanReview}
							<p class="text-xs text-base-content/60">Workspace members cannot rate their own listing.</p>
						{:else}
							<p class="text-xs text-base-content/60">
								Tap a star to save your rating. Add a written review anytime.
							</p>
						{/if}
					</div>
				</div>
				<div class="flex lg:justify-end lg:pt-1">
					{#if pageVm.viewerCanReview}
						<Button type="button" variant="primary" class="gap-2" onclick={openCompose}>
							<AbstractIcon name={icons.Pencil.name} width="16" height="16" aria-hidden="true" />
							Write a review
						</Button>
					{:else if !isLoggedIn}
						<Button href={signInHref} variant="primary">Sign in to review</Button>
					{/if}
				</div>
			</div>
		</div>

		{#if reviews.length === 0}
			<p class="mt-6 text-sm text-base-content/65">No ratings yet. Be the first to share your experience.</p>
		{:else}
			<div class="mt-6 columns-1 gap-4 sm:columns-2">
				{#each reviews as review (review.id)}
					<article class="mb-4 break-inside-avoid rounded-2xl border border-base-300/80 bg-base-100 p-4">
						<div class="flex items-start justify-between gap-2">
							<div class="flex min-w-0 items-start gap-3">
								<Avatar.Root class="size-9 shrink-0 border border-base-300">
									{#if review.author.avatarUrl}
										<SupabaseUserAvatar
											url={review.author.avatarUrl}
											size={36}
											alt={authorLabel(review.author)}
											imageOnly
										/>
									{/if}
									<Avatar.Fallback class="bg-base-200 text-xs font-medium">
										{authorLabel(review.author)[0] ?? 'M'}
									</Avatar.Fallback>
								</Avatar.Root>
								<div class="min-w-0">
									<p class="truncate font-medium text-base-content">{authorLabel(review.author)}</p>
									<div class="mt-0.5 flex flex-wrap items-center gap-2">
										<StarRatingRow
											value={review.rating}
											starSize={16}
											filledClass="text-warning"
											emptyClass="text-base-content/30"
										/>
										<time class="text-xs text-base-content/55">
											{formatPassedTime(review.createdAt)}
										</time>
									</div>
								</div>
							</div>
							{#if isLoggedIn && !pageVm.viewerCanReplyAsMaker && !review.viewerReported}
								<DropdownMenu.Root>
									<DropdownMenu.Trigger
										class="btn btn-ghost btn-xs btn-square shrink-0"
										aria-label="Review options"
									>
										<AbstractIcon name={icons.MoreHorizontal.name} width="16" height="16" />
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-40">
										<DropdownMenu.Item
											class="text-error"
											disabled={presenter.reportingReviewId === review.id}
											onclick={() => void presenter.reportReview(listingSlug, review.id)}
										>
											<AbstractIcon name={icons.ShieldCheck.name} width="14" height="14" />
											Report
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							{/if}
						</div>

						<div class="mt-3 text-sm text-base-content/85">
							{#if review.body}
								{#if isLongBody(review.body) && !expandedReviewIds[review.id]}
									<p class="whitespace-pre-wrap">{review.body.slice(0, 220)}…</p>
									<button
										type="button"
										class="link link-neutral text-xs"
										onclick={() => toggleExpanded(review.id)}
									>
										Read more
									</button>
								{:else}
									<p class="whitespace-pre-wrap">{review.body}</p>
								{/if}
							{:else}
								<p class="italic text-base-content/50">Rated without comment</p>
							{/if}
						</div>

						{#if review.makerReply}
							<div class="mt-4 rounded-xl bg-base-200/80 p-3">
								<div class="mb-2 flex items-center gap-2">
									{#if productLogoUrl}
										<img
											src={productLogoUrl}
											alt=""
											class="size-6 rounded-md object-cover"
											loading="lazy"
										/>
									{/if}
									<span class="text-sm font-semibold">{productName}</span>
									<span class="badge badge-warning badge-sm font-semibold uppercase">Maker</span>
								</div>
								<p class="whitespace-pre-wrap text-sm text-base-content/85">{review.makerReply.body}</p>
							</div>
						{:else if pageVm.viewerCanReplyAsMaker}
							<div class="mt-4 space-y-2">
								<Textarea
									class="textarea-bordered min-h-20 w-full text-sm"
									placeholder="Reply as the product team…"
									value={replyDraftByReviewId[review.id] ?? ''}
									disabled={presenter.submittingReplyReviewId === review.id}
									oninput={(e) => {
										replyDraftByReviewId = {
											...replyDraftByReviewId,
											[review.id]: e.currentTarget.value
										};
									}}
								/>
								<Button
									type="button"
									size="sm"
									variant="outline"
									disabled={presenter.submittingReplyReviewId === review.id}
									onclick={() => void submitReply(review.id)}
								>
									Reply
								</Button>
							</div>
						{/if}
					</article>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<Dialog.Root bind:open={composeOpen}>
	<Dialog.Content class="max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Review {productName}</Dialog.Title>
			<Dialog.Description>Share a star rating. Add a short comment if you want.</Dialog.Description>
		</Dialog.Header>
		<div class="space-y-4 py-2">
			<div>
				<p class="mb-1 text-sm font-medium">Your rating</p>
				<div class="space-y-1">
					<StarRatingRow
						value={draftHoverRating ?? (draftRating || 0)}
						interactive
						starSize={22}
						disabled={presenter.submittingReview}
						filledClass="text-warning"
						emptyClass="text-base-content/30"
						onHover={(star) => (draftHoverRating = star)}
						onSelect={(star) => {
							draftRating = star;
						}}
					/>
					{#if (draftHoverRating ?? draftRating) >= 1}
						<span class="text-sm text-base-content/70">
							{launchProductReviewStarLabel(draftHoverRating ?? draftRating)}
						</span>
					{/if}
				</div>
			</div>
			<label class="form-control gap-1">
				<span class="text-sm font-medium">Comment (optional)</span>
				<Textarea
					class="textarea-bordered min-h-28"
					maxlength={4000}
					placeholder="What stood out about this product?"
					bind:value={composeBody}
					disabled={presenter.submittingReview}
				/>
			</label>
		</div>
		<Dialog.Footer>
			<Button type="button" variant="ghost" onclick={() => (composeOpen = false)}>Cancel</Button>
			<Button
				type="button"
				variant="primary"
				disabled={presenter.submittingReview}
				onclick={() => void submitCompose()}
			>
				Publish
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>