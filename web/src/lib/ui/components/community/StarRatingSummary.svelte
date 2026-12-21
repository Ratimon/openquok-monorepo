<script lang="ts">
	type Props = {
		averageRating: number;
		ratingsCount: number;
		class?: string;
	};

	let { averageRating, ratingsCount, class: className }: Props = $props();
</script>

<div class={['flex items-center gap-2 text-sm text-base-content/70', className]}>
	<span class="font-medium text-base-content">{averageRating.toFixed(1)}</span>
	<span>({ratingsCount} {ratingsCount === 1 ? 'rating' : 'ratings'})</span>
</div>