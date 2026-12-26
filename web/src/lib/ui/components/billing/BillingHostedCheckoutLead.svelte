<script lang="ts">
	type Props = {
		companyName?: string;
		headline?: string;
		body?: string;
	};

	let {
		companyName = 'OpenQuok',
		headline = `You're one step away from launching with ${companyName}`,
		body = 'Checkout opens secure Stripe payment in your browser. List prices are in USD; use the currency selector to pay in USD or your local currency.'
	}: Props = $props();
</script>

<h2 class="text-balance text-3xl font-semibold leading-tight md:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
	{headline}
</h2>
<p class="mt-4 max-w-xl text-base text-base-content/70">
	{body}
</p>