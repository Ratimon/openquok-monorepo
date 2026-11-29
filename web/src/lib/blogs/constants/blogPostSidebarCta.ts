/** Sticky sidebar CTA on public blog post pages (`BlogPost.svelte`). */

export const BLOG_POST_SIDEBAR_CTA_AVATAR_SRC = '/landing/social-profile.webp';

export const BLOG_POST_SIDEBAR_CTA_HEADLINE = 'Schedule every channel in one place?';

export const BLOG_POST_SIDEBAR_CTA_FEATURES = [
	{ emoji: '🤖', text: 'You run social media with your AI agent.' },
	{ emoji: '📂', text: 'You run directory launches from one profile.' },
	{ emoji: '📈', text: 'You watch SEO metrics for your site.' },
	{ emoji: '🆓', text: 'You start free. You do not need a card.' }
] as const;

export const BLOG_POST_SIDEBAR_CTA_PRIMARY_LABEL = 'Start free trial';