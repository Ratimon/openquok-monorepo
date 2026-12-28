<script lang="ts">
	import { onMount } from 'svelte';

	import type {
		LaunchShowcaseAdminQueueRowViewModel,
		LaunchShowcaseAdminSubmissionKind
	} from '$lib/launch-showcase/launch-showcase.types';
	import { launchShowcaseAdminRejectFormSchema } from '$lib/launch-showcase/launch-showcase.types';
	import { launchShowcaseAdminPresenter } from '$lib/launch-showcase/index';
	import { buildLiveProductHref } from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import type { LaunchShowcaseNoteRating } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import {
		Dialog,
		DialogContent,
		DialogDescription,
		DialogFooter,
		DialogHeader,
		DialogTitle
	} from '$lib/ui/dialog';
	import { Textarea } from '$lib/ui/textarea';
	import { toast } from '$lib/ui/sonner';
	import { absoluteUrl, url } from '$lib/utils/path';

	const rows = $derived(launchShowcaseAdminPresenter.rows);
	const loading = $derived(launchShowcaseAdminPresenter.loading);

	let rejectDialogOpen = $state(false);
	let rejectEntryId = $state<string | null>(null);
	let rejectProductName = $state<string | null>(null);
	let rejectionReason = $state('');
	let rejecting = $state(false);

	onMount(() => {
		void launchShowcaseAdminPresenter.loadQueue();
	});

	$effect(() => {
		if (rejectDialogOpen || rejecting) return;
		rejectEntryId = null;
		rejectProductName = null;
		rejectionReason = '';
	});

	function adminPreviewHref(slug: string): string {
		return absoluteUrl(url(buildLiveProductHref(slug)));
	}

	function chartProductHref(slug: string): string {
		return url(buildLiveProductHref(slug));
	}

	function formatQueuedAt(iso: string | null): string {
		if (!iso) return '—';
		return new Date(iso).toLocaleString();
	}

	function submissionKindLabel(kind: LaunchShowcaseAdminSubmissionKind): string {
		switch (kind) {
			case 'first_listing':
				return 'First listing';
			case 'additional_listing':
				return 'Additional listing';
			case 'resubmit_after_reject':
				return 'Resubmit after reject';
		}
	}

	function ratingLabel(rating: LaunchShowcaseNoteRating): string {
		switch (rating) {
			case 'helpful':
				return 'Helpful';
			case 'somewhat_helpful':
				return 'Somewhat helpful';
			case 'not_helpful':
				return 'Not helpful';
		}
	}

	function submitterLabel(row: LaunchShowcaseAdminQueueRowViewModel): string {
		if (row.submitterDisplayName?.trim()) {
			return row.submitterEmail
				? `${row.submitterDisplayName} (${row.submitterEmail})`
				: row.submitterDisplayName;
		}
		return row.submitterEmail ?? row.submitterUserId;
	}

	function gateSummary(row: LaunchShowcaseAdminQueueRowViewModel): string {
		const gate = row.submitGate;
		if (gate.waived) return 'Gate waived (seed/bootstrap only)';
		if (gate.gateCreditedForResubmit) return 'Gate credited — resubmit after reject';
		const parts: string[] = [];
		parts.push(`Note ${gate.noteSatisfied ? 'satisfied' : 'missing'}`);
		parts.push(`Rating ${gate.ratingSatisfied ? 'satisfied' : 'missing'}`);
		return parts.join(' · ');
	}

	function openRejectDialog(row: LaunchShowcaseAdminQueueRowViewModel): void {
		rejectEntryId = row.id;
		rejectProductName = row.productName ?? row.slug;
		rejectionReason = '';
		rejectDialogOpen = true;
	}

	function closeRejectDialog(): void {
		if (rejecting) return;
		rejectDialogOpen = false;
		rejectEntryId = null;
		rejectProductName = null;
		rejectionReason = '';
	}

	async function confirmReject(e: Event): Promise<void> {
		e.preventDefault();
		const entryId = rejectEntryId;
		if (!entryId) return;

		const parsed = launchShowcaseAdminRejectFormSchema.safeParse({ rejectionReason });
		if (!parsed.success) {
			toast.error(parsed.error.issues.map((i) => i.message).join(' '));
			return;
		}

		rejecting = true;
		try {
			await launchShowcaseAdminPresenter.review(entryId, 'rejected', {
				rejectionReason: parsed.data.rejectionReason
			});
			rejectDialogOpen = false;
		} finally {
			rejecting = false;
		}
	}
</script>

<div class="p-4 md:p-6">
	<h1 class="text-xl font-semibold text-base-content">Listing review</h1>
	<p class="mt-1 text-sm text-base-content/70">
		Queued product listings awaiting approval. Rejections keep the page in owner preview with
		<code class="text-xs">noindex</code>; owners see your reason on their workspace listing.
	</p>

	{#if loading}
		<div class="mt-6">
			<span class="loading loading-spinner loading-md"></span>
		</div>
	{:else if rows.length === 0}
		<p class="mt-6 text-sm text-base-content/70">No listings in the review queue.</p>
	{:else}
		<div class="mt-6 overflow-x-auto">
			<table class="table table-sm">
				<thead>
					<tr>
						<th>Product</th>
						<th>Submission</th>
						<th>Community gate</th>
						<th class="text-end">Review</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.id)}
						<tr>
							<td class="align-top">
								<div class="font-medium">{row.productName ?? 'Untitled'}</div>
								{#if row.tagline}
									<div class="text-xs text-base-content/60">{row.tagline}</div>
								{/if}
								<div class="mt-1 text-xs text-base-content/60">
									<code>{row.slug}</code> · <span class="capitalize">{row.launchSku}</span>
									{#if row.websiteUrl}
										· <span class="max-w-[14rem] truncate align-bottom">{row.websiteUrl}</span>
									{/if}
								</div>
							</td>
							<td class="align-top text-xs">
								<div class="font-medium text-base-content">{row.organizationName}</div>
								<div class="mt-1 text-base-content/70">{submitterLabel(row)}</div>
								<div class="mt-1 text-base-content/60">
									Queued {formatQueuedAt(row.reviewQueuedAt)}
								</div>
								<div class="mt-1">
									<span class="badge badge-ghost badge-sm">{submissionKindLabel(row.submissionKind)}</span>
								</div>
							</td>
							<td class="align-top text-xs">
								<p class="text-base-content/80">{gateSummary(row)}</p>
								{#if row.submitGate.gateCreditedForResubmit}
									<p class="mt-1 text-base-content/60">
										No new chart note or rating required for this resubmit.
									</p>
								{:else if !row.submitGate.waived && row.gateEvidence}
									{#if row.gateEvidence.note}
										<div class="mt-2 rounded-md border border-base-300/80 bg-base-200/40 p-2">
											<p class="font-medium text-base-content/80">Qualifying note</p>
											<p class="mt-1 whitespace-pre-wrap text-base-content/70">
												{row.gateEvidence.note.bodySnippet}
											</p>
											<p class="mt-1 text-base-content/50">
												On
												<a
													class="link link-primary"
													href={chartProductHref(row.gateEvidence.note.chartEntrySlug)}
													target="_blank"
													rel="noopener noreferrer"
												>
													{row.gateEvidence.note.chartProductName ??
														row.gateEvidence.note.chartEntrySlug}
												</a>
												· {formatQueuedAt(row.gateEvidence.note.createdAt)}
											</p>
										</div>
									{/if}
									{#if row.gateEvidence.rating}
										<div class="mt-2 rounded-md border border-base-300/80 bg-base-200/40 p-2">
											<p class="font-medium text-base-content/80">Qualifying rating</p>
											<p class="mt-1 text-base-content/70">
												{ratingLabel(row.gateEvidence.rating.rating)} on
												<a
													class="link link-primary"
													href={chartProductHref(row.gateEvidence.rating.chartEntrySlug)}
													target="_blank"
													rel="noopener noreferrer"
												>
													{row.gateEvidence.rating.chartProductName ??
														row.gateEvidence.rating.chartEntrySlug}
												</a>
												· {formatQueuedAt(row.gateEvidence.rating.createdAt)}
											</p>
										</div>
									{/if}
								{:else if !row.submitGate.waived}
									<p class="mt-1 text-base-content/60">No gate evidence loaded.</p>
								{/if}
							</td>
							<td class="align-top text-end">
								<div class="flex flex-wrap justify-end gap-2">
									<Button
										href={adminPreviewHref(row.slug)}
										variant="ghost"
										size="sm"
										target="_blank"
										rel="noopener noreferrer"
									>
										Preview (admin)
									</Button>
									<Button
										type="button"
										variant="primary"
										size="sm"
										onclick={() => void launchShowcaseAdminPresenter.review(row.id, 'approved')}
									>
										Approve
									</Button>
									<Button
										type="button"
										variant="outline"
										size="sm"
										class="text-error"
										onclick={() => openRejectDialog(row)}
									>
										Reject
									</Button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<Dialog bind:open={rejectDialogOpen}>
	<DialogContent class="max-w-lg">
		<form onsubmit={confirmReject}>
			<DialogHeader>
				<DialogTitle>Reject listing</DialogTitle>
				<DialogDescription>
					{#if rejectProductName}
						Owners see this reason on <span class="font-medium">{rejectProductName}</span> while they fix
						the listing.
					{:else}
						Provide feedback for the submitter. This is emailed to them and shown in the workspace.
					{/if}
				</DialogDescription>
			</DialogHeader>
			<div class="py-4">
				<label class="text-sm font-medium" for="launch-showcase-reject-reason">
					Rejection reason <span class="text-error">*</span>
				</label>
				<Textarea
					id="launch-showcase-reject-reason"
					class="mt-2 min-h-[8rem]"
					placeholder="Explain what must change before this listing can go live (at least 10 characters)."
					bind:value={rejectionReason}
					disabled={rejecting}
					maxlength={2000}
				/>
			</div>
			<DialogFooter>
				<Button type="button" variant="ghost" disabled={rejecting} onclick={() => closeRejectDialog()}>
					Cancel
				</Button>
				<Button type="submit" variant="primary" class="text-error" disabled={rejecting}>
					{#if rejecting}
						<span class="loading loading-spinner loading-xs"></span>
					{/if}
					Reject listing
				</Button>
			</DialogFooter>
		</form>
	</DialogContent>
</Dialog>