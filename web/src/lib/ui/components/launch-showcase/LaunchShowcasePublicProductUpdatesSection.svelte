<script lang="ts">
	import { untrack } from 'svelte';

	import { LAUNCH_SHOWCASE_PUBLIC_PRODUCT_UPDATES_LIST_LIMIT } from '$lib/launch-showcase/utils/product/publicLaunchProductPageChrome';
	import { launchShowcaseProductUpdatesPresenter } from '$lib/launch-showcase/LaunchShowcaseProductUpdates.presenter.svelte';
	import type {
		LaunchShowcaseProductUpdateAuthorViewModel,
		LaunchShowcaseProductUpdateCommentViewModel,
		LaunchShowcaseProductUpdateMetricsSnapshotViewModel,
		LaunchShowcaseProductUpdateViewModel,
		LaunchShowcaseProductUpdatesPageViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { withAuthRedirectQuery } from '$lib/posts/utils/buildGuestComposerAuthHrefs';
	import { getRootPathSignin } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { absoluteUrl, route } from '$lib/utils/path';
	import { icons } from '$data/icons';
	import { toast } from '$lib/ui/sonner';
	import { cn, formatPassedTime } from '$lib/ui/helpers/common';

	import * as Avatar from '$lib/ui/components/avatar';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import LaunchShowcaseProductUpdateRichText from '$lib/ui/components/launch-showcase/LaunchShowcaseProductUpdateRichText.svelte';
	import SupabaseUserAvatar from '$lib/ui/supabase/SupabaseUserAvatar.svelte';
	import { Textarea } from '$lib/ui/textarea';
	import { stripHtmlToPlainText, truncatePlainText } from '$lib/utils/plainTextFromHtml';

	function setRecordValue(
		record: Record<string, string>,
		key: string,
		value: string
	): Record<string, string> {
		return { ...record, [key]: value };
	}

	type Props = {
		productName: string;
		listingSlug: string;
		initialUpdatesPageVm?: LaunchShowcaseProductUpdatesPageViewModel | null;
		isLoggedIn: boolean;
		signInReturnPath: string;
	};

	let {
		productName,
		listingSlug,
		initialUpdatesPageVm = null,
		isLoggedIn,
		signInReturnPath
	}: Props = $props();

	const presenter = launchShowcaseProductUpdatesPresenter;

	const publicUpdatesListQuery = {
		limit: LAUNCH_SHOWCASE_PUBLIC_PRODUCT_UPDATES_LIST_LIMIT,
		offset: 0
	} as const;

	const signInHref = $derived(
		absoluteUrl(withAuthRedirectQuery(route(getRootPathSignin()), signInReturnPath))
	);

	let expandedBodyByUpdateId = $state<Record<string, boolean>>({});
	let threadOpenByUpdateId = $state<Record<string, boolean>>({});
	let commentDraftByUpdateId = $state<Record<string, string>>({});
	let replyDraftByCommentId = $state<Record<string, string>>({});
	let replyOpenByCommentId = $state<Record<string, boolean>>({});

	const pageVm = $derived(presenter.pageVm);
	const updates = $derived(pageVm?.updates ?? []);

	$effect(() => {
		const initial = initialUpdatesPageVm;
		if (initial) {
			presenter.seedPageVm(initial);
		}
	});

	$effect(() => {
		const slug = listingSlug.trim().toLowerCase();
		if (!slug) return;
		void untrack(() => presenter.load(slug, { listQuery: publicUpdatesListQuery }));
	});

	function authorLabel(author: LaunchShowcaseProductUpdateAuthorViewModel): string {
		return author.fullName?.trim() || author.username?.trim() || 'Member';
	}

	function isLongBody(body: string): boolean {
		return stripHtmlToPlainText(body).length > 320;
	}

	function bodyPreview(body: string): string {
		return truncatePlainText(stripHtmlToPlainText(body), 320);
	}

	function metricsLine(
		snapshot: LaunchShowcaseProductUpdateMetricsSnapshotViewModel | null
	): string | null {
		if (!snapshot) return null;
		const parts: string[] = [];
		if (typeof snapshot.followerCount === 'number') {
			parts.push(
				`${snapshot.followerCount} ${snapshot.followerCount === 1 ? 'follower' : 'followers'}`
			);
		}
		if (typeof snapshot.reviewCount === 'number') {
			parts.push(`${snapshot.reviewCount} ${snapshot.reviewCount === 1 ? 'review' : 'reviews'}`);
		}
		if (snapshot.averageRating != null) {
			parts.push(`${snapshot.averageRating.toFixed(1)} avg rating`);
		}
		return parts.length > 0 ? parts.join(' · ') : null;
	}

	function requireSignIn(actionLabel: string): boolean {
		if (isLoggedIn) return true;
		toast.error(`Sign in to ${actionLabel}.`);
		return false;
	}

	async function onToggleUpdateLike(update: LaunchShowcaseProductUpdateViewModel): Promise<void> {
		if (!requireSignIn('like updates')) return;
		await presenter.toggleUpdateLike(listingSlug, update.id, update.viewerLiked);
	}

	async function onToggleCommentLike(comment: LaunchShowcaseProductUpdateCommentViewModel): Promise<void> {
		if (!requireSignIn('like comments')) return;
		await presenter.toggleCommentLike(listingSlug, comment.id, comment.viewerLiked);
	}

	async function submitComment(updateId: string): Promise<void> {
		if (!requireSignIn('comment')) return;
		const body = commentDraftByUpdateId[updateId] ?? '';
		const ok = await presenter.addComment(listingSlug, updateId, body);
		if (ok) {
			commentDraftByUpdateId = { ...commentDraftByUpdateId, [updateId]: '' };
			threadOpenByUpdateId = { ...threadOpenByUpdateId, [updateId]: true };
		}
	}

	async function submitReply(commentId: string): Promise<void> {
		if (!requireSignIn('reply')) return;
		const body = replyDraftByCommentId[commentId] ?? '';
		const ok = await presenter.addReply(listingSlug, commentId, body);
		if (ok) {
			replyDraftByCommentId = { ...replyDraftByCommentId, [commentId]: '' };
			replyOpenByCommentId = { ...replyOpenByCommentId, [commentId]: false };
		}
	}

	function updateHasVisibleComments(update: LaunchShowcaseProductUpdateViewModel): boolean {
		return update.commentCount > 0 || update.comments.length > 0;
	}

	function threadPanelOpen(
		update: LaunchShowcaseProductUpdateViewModel
	): boolean {
		if (updateHasVisibleComments(update)) return true;
		return threadOpenByUpdateId[update.id] === true;
	}

	function toggleThread(update: LaunchShowcaseProductUpdateViewModel): void {
		if (!isLoggedIn && updateHasVisibleComments(update)) return;
		const updateId = update.id;
		threadOpenByUpdateId = {
			...threadOpenByUpdateId,
			[updateId]: !threadOpenByUpdateId[updateId]
		};
	}
</script>

{#snippet commentRow(comment: LaunchShowcaseProductUpdateCommentViewModel, nested: boolean)}
	<article class={cn('flex gap-3', nested && 'mt-3 border-l-2 border-base-300/70 pl-3')}>
		<Avatar.Root class="size-8 shrink-0 border border-base-300">
			{#if comment.author.avatarUrl}
				<SupabaseUserAvatar
					url={comment.author.avatarUrl}
					size={32}
					alt={authorLabel(comment.author)}
					imageOnly
				/>
			{/if}
			<Avatar.Fallback class="bg-base-200 text-xs font-medium">
				{authorLabel(comment.author)[0] ?? 'M'}
			</Avatar.Fallback>
		</Avatar.Root>
		<div class="min-w-0 flex-1 space-y-1">
			<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
				<span class="text-sm font-semibold text-base-content">{authorLabel(comment.author)}</span>
				{#if comment.author.isMaker}
					<span class="badge badge-sm badge-primary badge-outline">Maker</span>
				{/if}
				<time class="text-xs text-base-content/55" datetime={comment.createdAt}>
					{formatPassedTime(comment.createdAt)}
				</time>
			</div>
			<p class="text-sm leading-relaxed text-base-content/90 whitespace-pre-wrap">{comment.body}</p>
			<div class="flex flex-wrap items-center gap-2 pt-0.5">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					class={cn(
						'h-8 gap-1 px-2 text-base-content/70',
						comment.viewerLiked && 'text-primary'
					)}
					disabled={presenter.togglingCommentLikeId === comment.id}
					onclick={() => void onToggleCommentLike(comment)}
				>
					<AbstractIcon name={icons.ThumbsUp.name} width="14" height="14" aria-hidden="true" />
					<span class="text-xs tabular-nums">{comment.likeCount}</span>
				</Button>
				{#if !nested}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						class="h-8 px-2 text-xs text-base-content/70"
						onclick={() => {
							if (!isLoggedIn) {
								toast.error('Sign in to reply.');
								return;
							}
							replyOpenByCommentId = {
								...replyOpenByCommentId,
								[comment.id]: !replyOpenByCommentId[comment.id]
							};
						}}
					>
						Reply
					</Button>
				{/if}
			</div>
			{#if replyOpenByCommentId[comment.id]}
				<div class="space-y-2 pt-1">
					<Textarea
						rows={2}
						placeholder="Write a reply…"
						class="textarea-bordered min-h-16 w-full text-sm"
						value={replyDraftByCommentId[comment.id] ?? ''}
						disabled={presenter.submittingReplyCommentId === comment.id}
						oninput={(e) => {
							replyDraftByCommentId = setRecordValue(
								replyDraftByCommentId,
								comment.id,
								e.currentTarget.value
							);
						}}
					/>
					<div class="flex flex-wrap gap-2">
						<Button
							type="button"
							size="sm"
							disabled={presenter.submittingReplyCommentId === comment.id}
							onclick={() => void submitReply(comment.id)}
						>
							Post reply
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onclick={() => {
								replyOpenByCommentId = { ...replyOpenByCommentId, [comment.id]: false };
							}}
						>
							Cancel
						</Button>
					</div>
				</div>
			{/if}
			{#each comment.replies as reply (reply.id)}
				{@render commentRow(reply, true)}
			{/each}
		</div>
	</article>
{/snippet}

<div class="mt-4">
	{#if presenter.loading && !pageVm}
		<p class="text-sm text-base-content/60">Loading updates…</p>
	{:else if presenter.loadFailed && !pageVm}
		<div
			class="flex flex-col gap-3 rounded-2xl border border-base-300/80 bg-base-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"
		>
			<p class="text-sm text-base-content/70">Updates could not be loaded right now.</p>
			<Button
				type="button"
				variant="outline"
				size="sm"
				onclick={() =>
					void presenter.load(listingSlug.trim().toLowerCase(), {
						listQuery: publicUpdatesListQuery
					})}
			>
				Try again
			</Button>
		</div>
	{:else if pageVm}
		{#if updates.length === 0}
			<div class="rounded-2xl border border-base-300/80 bg-base-100 p-4 sm:p-6">
				<p class="text-sm text-base-content/70">
					{productName} has not posted a product update yet.
				</p>
			</div>
		{:else}
			<ul class="space-y-4">
				{#each updates as update (update.id)}
					{@const metrics = metricsLine(update.metricsSnapshot)}
					{@const showThreadPanel = threadPanelOpen(update) || isLoggedIn}
					<li class="rounded-2xl border border-base-300/80 bg-base-100 p-4 sm:p-6">
						<div class="flex gap-3">
							<Avatar.Root class="size-10 shrink-0 border border-base-300">
								{#if update.author.avatarUrl}
									<SupabaseUserAvatar
										url={update.author.avatarUrl}
										size={40}
										alt={authorLabel(update.author)}
										imageOnly
									/>
								{/if}
								<Avatar.Fallback class="bg-base-200 text-sm font-medium">
									{authorLabel(update.author)[0] ?? 'M'}
								</Avatar.Fallback>
							</Avatar.Root>
							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
									<span class="font-semibold text-base-content">{authorLabel(update.author)}</span>
									{#if update.author.isMaker}
										<span class="badge badge-sm badge-primary badge-outline">Maker</span>
									{/if}
									<time class="text-xs text-base-content/55" datetime={update.createdAt}>
										{formatPassedTime(update.createdAt)}
									</time>
								</div>
								{#if update.title?.trim()}
									<h3 class="mt-2 text-base font-semibold text-base-content">{update.title}</h3>
								{/if}
								{#if metrics}
									<p class="mt-2 text-xs text-base-content/60">{metrics}</p>
								{/if}
								<div class="mt-2 text-sm leading-relaxed text-base-content/90">
									{#if isLongBody(update.body) && !expandedBodyByUpdateId[update.id]}
										<p class="whitespace-pre-wrap">{bodyPreview(update.body)}</p>
										<button
											type="button"
											class="link link-neutral mt-1 text-sm font-medium"
											onclick={() => {
												expandedBodyByUpdateId = {
													...expandedBodyByUpdateId,
													[update.id]: true
												};
											}}
										>
											Show more
										</button>
									{:else}
										<LaunchShowcaseProductUpdateRichText html={update.body} />
										{#if isLongBody(update.body)}
											<button
												type="button"
												class="link link-neutral mt-1 text-sm font-medium"
												onclick={() => {
													expandedBodyByUpdateId = {
														...expandedBodyByUpdateId,
														[update.id]: false
													};
												}}
											>
												Show less
											</button>
										{/if}
									{/if}
								</div>
								<div class="mt-3 flex flex-wrap items-center gap-2">
									<Button
										type="button"
										variant="ghost"
										size="sm"
										class={cn(
											'h-8 gap-1.5 px-2 text-base-content/70',
											update.viewerLiked && 'text-primary'
										)}
										disabled={presenter.togglingUpdateLikeId === update.id}
										onclick={() => void onToggleUpdateLike(update)}
									>
										<AbstractIcon
											name={icons.ThumbsUp.name}
											width="16"
											height="16"
											aria-hidden="true"
										/>
										<span class="text-sm tabular-nums">{update.likeCount}</span>
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										class="h-8 px-2 text-sm text-base-content/70"
										onclick={() => toggleThread(update)}
									>
										{update.commentCount}
										{update.commentCount === 1 ? 'comment' : 'comments'}
									</Button>
								</div>

								{#if showThreadPanel}
									<div class="mt-4 space-y-4 border-t border-base-300/60 pt-4">
										{#each update.comments as comment (comment.id)}
											{@render commentRow(comment, false)}
										{/each}

										{#if isLoggedIn}
											<div class="space-y-2">
												<Textarea
													rows={3}
													placeholder="Add a comment…"
													class="textarea-bordered min-h-20 w-full text-sm"
													value={commentDraftByUpdateId[update.id] ?? ''}
													disabled={presenter.submittingCommentUpdateId === update.id}
													oninput={(e) => {
														commentDraftByUpdateId = setRecordValue(
															commentDraftByUpdateId,
															update.id,
															e.currentTarget.value
														);
													}}
												/>
												<Button
													type="button"
													size="sm"
													disabled={presenter.submittingCommentUpdateId === update.id}
													onclick={() => void submitComment(update.id)}
												>
													Post comment
												</Button>
											</div>
										{:else}
											<p class="text-sm text-base-content/65">
												<a href={signInHref} class="link link-neutral font-medium">Sign in</a>
												to comment on this update.
											</p>
										{/if}
									</div>
								{:else if !isLoggedIn}
									<p class="mt-2 text-sm text-base-content/65">
										<a href={signInHref} class="link link-neutral font-medium">Sign in</a>
										to join the discussion.
									</p>
								{:else}
									<Button
										type="button"
										variant="ghost"
										size="sm"
										class="mt-2 h-8 px-0 text-sm text-base-content/70"
										onclick={() => toggleThread(update)}
									>
										Add comment
									</Button>
								{/if}
							</div>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>