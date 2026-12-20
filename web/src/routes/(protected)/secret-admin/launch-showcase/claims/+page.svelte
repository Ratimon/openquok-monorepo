<script lang="ts">
	import { onMount } from 'svelte';

	import { getRootPathPublicClaim } from '$lib/area-public/constants/getRootPathPublicClaim';
	import {
		launchShowcaseAdminCreateClaimFormSchema,
		launchShowcaseClaimsAdminPresenter
	} from '$lib/launch-showcase/index';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { toast } from '$lib/ui/sonner';
	import { absoluteUrl, route } from '$lib/utils/path';

	const rows = $derived(launchShowcaseClaimsAdminPresenter.rows);
	const loading = $derived(launchShowcaseClaimsAdminPresenter.loading);
	const lastOutreachUrl = $derived(launchShowcaseClaimsAdminPresenter.lastOutreachUrl);

	let showCreate = $state(false);
	let recipientEmail = $state('');
	let businessName = $state('');
	let tagline = $state('');
	let logoUrl = $state('');
	let sourceUrl = $state('');
	let creating = $state(false);

	onMount(() => {
		void launchShowcaseClaimsAdminPresenter.loadClaims();
	});

	function buildOutreachUrl(claimId: string, token: string): string {
		const path = route(getRootPathPublicClaim(claimId));
		return absoluteUrl(`${path}?token=${encodeURIComponent(token)}`);
	}

	function claimPathOnly(claimId: string): string {
		return absoluteUrl(route(getRootPathPublicClaim(claimId)));
	}

	async function copyText(value: string, label: string) {
		try {
			await navigator.clipboard.writeText(value);
			toast.success(`${label} copied.`);
		} catch {
			toast.error('Copy failed — select the URL manually.');
		}
	}

	async function onCreateClaim() {
		const result = launchShowcaseAdminCreateClaimFormSchema.safeParse({
			recipientEmail,
			businessName,
			tagline: tagline || undefined,
			logoUrl: logoUrl || undefined,
			sourceUrl: sourceUrl || undefined
		});
		if (!result.success) {
			toast.error(result.error.issues.map((i) => i.message).join(' '));
			return;
		}
		creating = true;
		try {
			const ok = await launchShowcaseClaimsAdminPresenter.createClaim(
				result.data,
				buildOutreachUrl
			);
			if (ok) {
				recipientEmail = '';
				businessName = '';
				tagline = '';
				logoUrl = '';
				sourceUrl = '';
				showCreate = false;
			}
		} finally {
			creating = false;
		}
	}

	function formatWhen(iso: string | null): string {
		if (!iso) return '—';
		return new Date(iso).toLocaleString();
	}
</script>

<div class="p-4 md:p-6">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-xl font-semibold text-base-content">Outreach claims</h1>
			<p class="mt-1 max-w-2xl text-sm text-base-content/70">
				Create a prefilled claim, copy the outreach URL (includes a one-time token), and mark it sent
				after you email the recipient. Mail sending stays manual in this slice.
			</p>
		</div>
		<Button type="button" variant="primary" size="sm" onclick={() => (showCreate = !showCreate)}>
			{showCreate ? 'Close form' : 'New claim'}
		</Button>
	</div>

	{#if lastOutreachUrl}
		<div class="mt-4 rounded-xl border border-warning/40 bg-warning/10 p-4">
			<p class="text-sm font-medium text-base-content">Outreach URL (copy now — token is not stored)</p>
			<code class="mt-2 block break-all text-xs text-base-content/80">{lastOutreachUrl}</code>
			<div class="mt-3 flex flex-wrap gap-2">
				<Button
					type="button"
					variant="secondary"
					size="sm"
					onclick={() => void copyText(lastOutreachUrl, 'Outreach URL')}
				>
					Copy outreach URL
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					onclick={() => launchShowcaseClaimsAdminPresenter.clearLastOutreachUrl()}
				>
					Dismiss
				</Button>
			</div>
		</div>
	{/if}

	{#if showCreate}
		<form
			class="mt-6 grid max-w-xl gap-4 rounded-xl border border-base-300 bg-base-100 p-4"
			onsubmit={(e) => {
				e.preventDefault();
				void onCreateClaim();
			}}
		>
			<label class="form-control w-full">
				<span class="label-text">Recipient email</span>
				<input class="input input-bordered w-full" type="email" bind:value={recipientEmail} required />
			</label>
			<label class="form-control w-full">
				<span class="label-text">Business name</span>
				<input class="input input-bordered w-full" type="text" bind:value={businessName} required />
			</label>
			<label class="form-control w-full">
				<span class="label-text">Tagline (optional)</span>
				<input class="input input-bordered w-full" type="text" bind:value={tagline} />
			</label>
			<label class="form-control w-full">
				<span class="label-text">Logo URL (optional)</span>
				<input class="input input-bordered w-full" type="url" bind:value={logoUrl} />
			</label>
			<label class="form-control w-full">
				<span class="label-text">Source URL (optional)</span>
				<input class="input input-bordered w-full" type="url" bind:value={sourceUrl} />
			</label>
			<Button type="submit" variant="primary" disabled={creating}>
				{creating ? 'Creating…' : 'Create claim'}
			</Button>
		</form>
	{/if}

	{#if loading}
		<div class="mt-6">
			<span class="loading loading-spinner loading-md"></span>
		</div>
	{:else if rows.length === 0}
		<p class="mt-6 text-sm text-base-content/70">No outreach claims yet.</p>
	{:else}
		<div class="mt-6 overflow-x-auto">
			<table class="table table-sm">
				<thead>
					<tr>
						<th>Recipient</th>
						<th>Business</th>
						<th>Sent</th>
						<th>Claimed</th>
						<th class="text-end">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.id)}
						<tr class:opacity-60={row.isExpired}>
							<td class="text-xs">{row.recipientEmail}</td>
							<td>
								<div class="font-medium">{row.businessName}</div>
								{#if row.tagline}
									<div class="text-xs text-base-content/60">{row.tagline}</div>
								{/if}
							</td>
							<td class="text-xs whitespace-nowrap">{formatWhen(row.outreachSentAt)}</td>
							<td class="text-xs whitespace-nowrap">
								{row.claimedAt ? formatWhen(row.claimedAt) : '—'}
							</td>
							<td class="text-end">
								<div class="flex flex-wrap justify-end gap-2">
									<Button
										type="button"
										variant="ghost"
										size="sm"
										onclick={() => void copyText(claimPathOnly(row.id), 'Claim path')}
									>
										Copy /claim path
									</Button>
									{#if !row.outreachSentAt}
										<Button
											type="button"
											variant="outline"
											size="sm"
											onclick={() => void launchShowcaseClaimsAdminPresenter.markSent(row.id)}
										>
											Mark sent
										</Button>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>