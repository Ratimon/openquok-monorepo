<script lang="ts">
	import {
		BLOG_POST_SIDEBAR_CTA_AVATAR_SRC,
		BLOG_POST_SIDEBAR_CTA_DOM_ID,
		BLOG_POST_SIDEBAR_CTA_FEATURES,
		BLOG_POST_SIDEBAR_CTA_HEADLINE,
		BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL
	} from '$lib/blogs/constants/blogPostSidebarCta';
	import { getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { cn } from '$lib/ui/helpers/common';
	import { url } from '$lib/utils/path';

	import BannerCtaLink from '$lib/ui/templates/banners/BannerCtaLink.svelte';

	type Props = {
		class?: string;
	};

	let { class: className = '' }: Props = $props();

	// /sign-up
	const rootPathSignUp = getRootPathSignup();
	const signUpHref = $derived(url(`/${rootPathSignUp}`));
</script>

<aside
	id={BLOG_POST_SIDEBAR_CTA_DOM_ID}
	class={cn('w-full', className)}
	aria-labelledby="sidebar-cta-heading"
	data-testid="sidebar-cta-banner"
>
	<div
		class="flex w-full flex-col items-center gap-3 rounded-2xl border border-primary/30 bg-primary px-3 py-4 text-center text-primary-content shadow-md"
	>
		<div class="size-10 shrink-0 overflow-hidden rounded-full ring-2 ring-primary-content/40">
			<img
				src={BLOG_POST_SIDEBAR_CTA_AVATAR_SRC}
				width="40"
				height="40"
				alt=""
				class="size-full object-cover"
				loading="lazy"
				decoding="async"
			/>
		</div>

		<h2 id="sidebar-cta-heading" class="text-sm leading-snug font-bold">
			{BLOG_POST_SIDEBAR_CTA_HEADLINE}
		</h2>

		<ul class="w-full space-y-1.5 text-left text-xs leading-snug">
			{#each BLOG_POST_SIDEBAR_CTA_FEATURES as feature (feature.text)}
				<li class="flex gap-1.5">
					<span class="shrink-0" aria-hidden="true">{feature.emoji}</span>
					<span class="text-primary-content/95">{feature.text}</span>
				</li>
			{/each}
		</ul>

		<BannerCtaLink
			ctaText={BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL}
			ctaHref={signUpHref}
			variant="inverted"
			class="w-full px-3 py-2 text-xs"
		/>
	</div>
</aside>