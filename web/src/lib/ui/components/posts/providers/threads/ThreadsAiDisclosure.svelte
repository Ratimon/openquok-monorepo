<script lang="ts">
	type Props = {
		madeWithAi?: boolean;
		disabled?: boolean;
	};

	let { madeWithAi = $bindable(false), disabled = false }: Props = $props();
</script>

<div class="space-y-2">
	<div class="text-xs font-medium text-base-content/70">AI-generated content</div>
	<label class="flex items-start gap-2 text-sm text-base-content/80">
		<input
			type="checkbox"
			class="checkbox checkbox-primary checkbox-sm mt-0.5"
			bind:checked={madeWithAi}
			{disabled}
		/>
		<span>
			<span class="block">Disclose AI-generated or AI-edited content</span>
			<span class="mt-0.5 block text-xs text-base-content/50">
				Applies Meta’s “AI info” self-disclosure on Threads.
			</span>
		</span>
	</label>
	<div
		class="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-base-content/80"
		role="note"
	>
		Meta can detect AI in your content. If you do not disclose it, reach may drop and Meta may
		restrict or ban your account.
	</div>
</div>