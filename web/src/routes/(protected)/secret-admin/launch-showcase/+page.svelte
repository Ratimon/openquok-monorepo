<script lang="ts">
	import { onMount } from 'svelte';

	import { launchShowcaseAdminPresenter } from '$lib/launch-showcase/index';
	import { buildLiveProductHref } from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { absoluteUrl, url } from '$lib/utils/path';

	const rows = $derived(launchShowcaseAdminPresenter.rows);
	const loading = $derived(launchShowcaseAdminPresenter.loading);

	onMount(() => {
		void launchShowcaseAdminPresenter.loadQueue();
	});

	function adminPreviewHref(slug: string): string {
		return absoluteUrl(url(buildLiveProductHref(slug)));
	}
</script>

<div class="p-4 md:p-6">
	<h1 class="text-xl font-semibold text-base-content">Launch showcase review</h1>
	<p class="mt-1 text-sm text-base-content/70">
		Queued product listings awaiting approval. Rejections keep the page in owner preview with
		<code class="text-xs">noindex</code>.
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
						<th>Slug</th>
						<th>Plan</th>
						<th>Website</th>
						<th class="text-end">Review</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.id)}
						<tr>
							<td>
								<div class="font-medium">{row.productName ?? 'Untitled'}</div>
								{#if row.tagline}
									<div class="text-xs text-base-content/60">{row.tagline}</div>
								{/if}
							</td>
							<td><code class="text-xs">{row.slug}</code></td>
							<td class="capitalize">{row.launchSku}</td>
							<td class="max-w-[12rem] truncate text-xs">
								{row.websiteUrl ?? '—'}
							</td>
							<td class="text-end">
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
										variant="secondary"
										size="sm"
										onclick={() =>
											void launchShowcaseAdminPresenter.review(row.id, 'approved', {
												submitGateWaived: true
											})}
									>
										Approve (seed/waive gate)
									</Button>
									<Button
										type="button"
										variant="outline"
										size="sm"
										class="text-error"
										onclick={() => void launchShowcaseAdminPresenter.review(row.id, 'rejected')}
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