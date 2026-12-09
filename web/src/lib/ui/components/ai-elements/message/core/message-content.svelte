<script lang="ts">
	import { cn } from '$lib/ui/helpers/common';
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";

	interface Props extends HTMLAttributes<HTMLDivElement> {
		class?: string;
		children: Snippet;
	}

	let { class: className, children, ...restProps }: Props = $props();
</script>

<div
	class={cn(
		"flex w-fit max-w-full min-w-0 flex-col gap-2 overflow-hidden text-sm",
		"group-[.is-user]:ml-auto group-[.is-user]:rounded-lg group-[.is-user]:bg-secondary group-[.is-user]:px-4 group-[.is-user]:py-3 group-[.is-user]:text-secondary-content",
		"group-[.is-assistant]:text-base-content",
		className
	)}
	{...restProps}
>
	{@render children()}
</div>
