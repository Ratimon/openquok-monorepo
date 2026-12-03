<script lang="ts">
	import { icons } from '$data/icons';

	import { BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL } from '$lib/blogs/constants/blogPostSidebarCta';
	import { getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { cn } from '$lib/ui/helpers/common';
	import { url } from '$lib/utils/path';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';

	type Props = {
		class?: string;
	};

	let { class: className = '' }: Props = $props();

	// /sign-up
	const rootPathSignUp = getRootPathSignup();
	const signUpHref = url(`/${rootPathSignUp}`);
</script>

<a
	href={signUpHref}
	aria-label={BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL}
	data-testid="blog-post-start-trial-fab"
	class={cn(
		'fixed right-6 bottom-[8.5rem] z-40 inline-flex items-center gap-1.5 rounded-full border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-neutral-950 shadow-lg transition hover:bg-white/90 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:hidden',
		className
	)}
>
	<span>{BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL}</span>
	<AbstractIcon name={icons.ChevronRight.name} class="size-4 shrink-0" width="16" height="16" />
	<AbstractIcon
		name={icons.ChevronRight.name}
		class="-ms-2 size-4 shrink-0"
		width="16"
		height="16"
		aria-hidden="true"
	/>
</a>