<script lang="ts">
	import Button from '$lib/ui/buttons/Button.svelte';
	import * as Dialog from '$lib/ui/dialog';

	type Props = {
		open?: boolean;
		signInHref: string;
		title?: string;
		description?: string;
	};

	let {
		open = $bindable(false),
		signInHref,
		title = 'Sign in to continue',
		description = 'Sign in to use this feature on the social chart.'
	}: Props = $props();
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-w-md" showCloseButton>
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			<Dialog.Description>{description}</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Dialog.Close>
				<Button type="button" variant="ghost">Not now</Button>
			</Dialog.Close>
			<Button href={signInHref} variant="primary" checkCurrent={false}>Sign in</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>