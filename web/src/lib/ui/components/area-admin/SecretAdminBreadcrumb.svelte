<script lang="ts">
	import * as Breadcrumb from '$lib/ui/breadcrumb';
	import { cn } from '$lib/ui/helpers/common';

	export type SecretAdminBreadcrumbItem = {
		label: string;
		href?: string | null;
	};

	type Props = {
		items: SecretAdminBreadcrumbItem[];
		class?: string;
	};

	let { items, class: className = '' }: Props = $props();
</script>

<Breadcrumb.Root class={cn('mb-4 max-w-full text-sm', className)}>
	<Breadcrumb.List class="flex flex-wrap items-center gap-1.5 text-base-content/70">
		{#each items as item, index (index)}
			{#if index > 0}
				<Breadcrumb.Separator class="text-base-content/40">/</Breadcrumb.Separator>
			{/if}
			<Breadcrumb.Item>
				{#if item.href?.trim()}
					<Breadcrumb.Link href={item.href} class="link link-hover text-base-content/80">
						{item.label}
					</Breadcrumb.Link>
				{:else}
					<Breadcrumb.Page class="font-medium text-base-content">{item.label}</Breadcrumb.Page>
				{/if}
			</Breadcrumb.Item>
		{/each}
	</Breadcrumb.List>
</Breadcrumb.Root>