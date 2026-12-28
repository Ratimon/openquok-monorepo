<script lang="ts">
	type Props = {
		reason: string;
		/** `banner` — full-width callout; `inline` — compact block for table cells. */
		variant?: 'banner' | 'inline';
	};

	let { reason, variant = 'banner' }: Props = $props();

	const trimmed = $derived(reason.trim());
</script>

{#if trimmed}
	<div
		class={variant === 'banner'
			? 'rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm text-base-content'
			: 'mt-2 max-w-md rounded-md border border-error/35 bg-error/10 px-3 py-2 text-xs text-base-content/90'}
		role="status"
	>
		<p class={variant === 'banner' ? 'font-medium text-base-content' : 'font-medium text-base-content/95'}>
			Review feedback
		</p>
		<p class="mt-1 whitespace-pre-wrap {variant === 'banner' ? 'text-base-content/85' : ''}">
			{trimmed}
		</p>
		{#if variant === 'banner'}
			<p class="mt-2 text-xs text-base-content/65">
				Update your listing and submit again when you are ready. Your prior chart note still counts toward
				resubmission.
			</p>
		{/if}
	</div>
{/if}