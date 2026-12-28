<script lang="ts">
	import {
		getRootPathSecretAdminLaunchShowcaseClaims,
		getRootPathSecretAdminLaunchShowcaseReview
	} from '$lib/area-admin/constants/getRootPathSecretAdminArea';
	import { url } from '$lib/utils/path';

	const listingReviewUrl = url(getRootPathSecretAdminLaunchShowcaseReview());
	const outreachClaimsUrl = url(getRootPathSecretAdminLaunchShowcaseClaims());
</script>

<div class="p-4 md:p-6">
	<h1 class="text-xl font-semibold text-base-content">Launch showcase</h1>
	<p class="mt-1 text-sm text-base-content/70">
		Approve social chart listings, verify submitters met the community gate, and send outreach claim
		links for unclaimed businesses.
	</p>

	<ul class="mt-4 list-disc list-inside space-y-1 text-sm">
		<li><a href={listingReviewUrl} class="link link-primary">Listing review queue</a></li>
		<li><a href={outreachClaimsUrl} class="link link-primary">Outreach claims</a></li>
	</ul>
</div>