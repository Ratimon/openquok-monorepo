<script lang="ts">
	import * as Avatar from '$lib/ui/components/avatar';

	import { getTestimonialInitials } from '$lib/ui/templates/testimonials/testimonialUi';

	type Props = {
		name: string;
		avatarSrc?: string;
		class?: string;
	};

	let { name, avatarSrc, class: className = '' }: Props = $props();

	const initials = $derived(getTestimonialInitials(name));
</script>

<Avatar.Root class="size-10 {className}">
	{#if avatarSrc}
		<Avatar.Image src={avatarSrc} alt={name} />
	{/if}
	<Avatar.Fallback class="bg-primary/15 text-xs font-semibold text-primary">
		{initials}
	</Avatar.Fallback>
</Avatar.Root>